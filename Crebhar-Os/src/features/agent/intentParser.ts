import { formatPaiseToInr, rupeesInputToPaise } from '@/core/utils/currency';
import { formatLocalDateKey } from '@/core/utils/date';
import { parseTaskText } from '@/core/utils/parseTask';

import type { AgentParserContext, ParsedAgentReply, WorkspaceLike } from './types';

function resolveTargetWorkspace(
  rawText: string,
  workspaces: readonly WorkspaceLike[],
  activeWorkspaceId: number | null
): { id: number; name: string } {
  const lower = rawText.toLowerCase();
  const activeList = workspaces.filter((w) => !w.archived);
  for (const ws of activeList) {
    if (lower.includes(ws.name.toLowerCase()) || lower.includes(ws.kind.toLowerCase())) {
      return { id: ws.id, name: ws.name };
    }
  }
  const active = activeList.find((w) => w.id === activeWorkspaceId) ?? activeList[0];
  return active ? { id: active.id, name: active.name } : { id: 1, name: 'Personal' };
}

/**
 * Layer 1 Offline Hinglish Rules Agent:
 * Deterministic intent detection across Tasks, Money, Study, Ideas, Notes, Vault & Print.
 * Never mutates SQLite; returns either an instant read-only answer or a Confirm-Card action.
 */
export function parseAgentIntent(rawInput: string, ctx: AgentParserContext): ParsedAgentReply {
  const clean = rawInput.trim();
  const lower = clean.toLowerCase();
  if (!clean) {
    return {
      replyText:
        'Kuch likho ya bolo — jaise "Office ka 500 petrol reimbursable" ya "Kal 9 baje dentist".',
      proposedAction: null,
    };
  }

  const targetWs = resolveTargetWorkspace(clean, ctx.workspaces, ctx.activeWorkspaceId);
  const todayKey = formatLocalDateKey(ctx.referenceDate ?? new Date());

  // 1. Read-only Money Query
  if (
    /(kharcha|expense|spend|income|balance|reimburs)/i.test(lower) &&
    /(kitna|total|summary|report|batao|bata|pending|hisab|status)/i.test(lower)
  ) {
    return {
      replyText:
        `Is mahine ka Money Summary:\n` +
        `• Income: ${formatPaiseToInr(ctx.monthIncomePaise)}\n` +
        `• Expense: ${formatPaiseToInr(ctx.monthExpensePaise)}\n` +
        `• Pending Reimbursements: ${formatPaiseToInr(ctx.pendingReimbursementPaise)}\n` +
        `• Aaj baaki tasks: ${ctx.pendingTodayTasksCount}`,
      proposedAction: null,
    };
  }

  // 2. Vault Print Shortcut: "print aadhaar", "kyc print", "bundle print"
  if (/\b(print|pdf|bundle)\b/i.test(lower) && ctx.docs.length >= 0) {
    const matchingDocs = ctx.docs.filter((d) => {
      const t = d.title.toLowerCase();
      return (
        lower.includes(t) || t.split(/\s+/).some((word) => word.length >= 3 && lower.includes(word))
      );
    });
    const docIdsCsv = matchingDocs.map((d) => d.id).join(',');
    return {
      replyText:
        matchingDocs.length > 0
          ? `A4 Print ready hai: ${matchingDocs.map((d) => d.title).join(', ')}. Confirm dabao print kholne ke liye.`
          : 'Vault A4 Print screen kholne ke liye confirm karo.',
      proposedAction: {
        kind: 'open_print_bundle',
        title: 'Open Vault Print',
        summary:
          matchingDocs.length > 0
            ? `${matchingDocs.length} matching docs selected`
            : 'All Print Layouts',
        workspaceId: targetWs.id,
        payload: { docIdsCsv },
      },
    };
  }

  // 3. Vault Search Read-Only: "aadhaar dikhao", "pan find", "passport expiry", "vault search"
  if (/\b(dikhao|search|find|vault|expiry|aadhaar|pan|passport|marksheet|license)\b/i.test(lower)) {
    const hits = ctx.docs.filter((d) => {
      const hay = `${d.title} ${d.docType}`.toLowerCase();
      return (
        lower.split(/\s+/).some((w) => w.length >= 3 && hay.includes(w)) || /\bvault\b/i.test(lower)
      );
    });
    if (hits.length > 0) {
      return {
        replyText: `Vault me ${hits.length} document mila:\n${hits
          .slice(0, 5)
          .map((d) => `• ${d.title} (${d.docType}${d.expiryDate ? `, exp ${d.expiryDate}` : ''})`)
          .join('\n')}`,
        proposedAction: {
          kind: 'open_vault_search',
          title: 'Open Vault',
          summary: `${hits.length} document match`,
          workspaceId: targetWs.id,
          payload: { docId: hits[0]?.id ?? null },
        },
      };
    }
  }

  // 4. Money Transaction Intent: "office ka 500 petrol reimbursable", "kharcha 250 chai", "income 10000"
  const explicitIncome = /\b(income|salary|payout|commission|mila|credit|earned)\b/i.test(lower);
  const explicitMoneyWord =
    /\b(kharcha|spent|spend|paid|expense|petrol|bill|rupaye|rs|₹|reimburs)\b/i.test(lower);
  const amountPattern = /(?:rs\.?|₹)?\s*(\d+(?:\.\d{1,2})?)\s*(?:rupaye|rs|inr)?/i;
  const amtHit = amountPattern.exec(clean);

  if ((explicitMoneyWord || explicitIncome) && amtHit && amtHit[1]) {
    try {
      const amountPaise = rupeesInputToPaise(amtHit[1]);
      const reimbursable = /\breimburs/i.test(lower);
      const kind =
        explicitIncome && !/\b(kharcha|spent|paid)\b/i.test(lower) ? 'income' : 'expense';
      const cleanedNote = clean
        .replace(amtHit[0], ' ')
        .replace(
          /\b(office|personal|startup|ka|ke|ki|reimbursable|reimburse|kharcha|spent|income)\b/gi,
          ' '
        )
        .replace(/\s+/g, ' ')
        .trim();
      const note = cleanedNote || clean;

      return {
        replyText: `[${targetWs.name}] ${kind === 'income' ? 'Income' : 'Expense'} ${formatPaiseToInr(amountPaise)}${reimbursable ? ' (Reimbursable)' : ''} note kiya — confirm karo:`,
        proposedAction: {
          kind: 'create_transaction',
          title: `Log ${kind === 'income' ? 'Income' : 'Expense'}`,
          summary: `${targetWs.name} · ${formatPaiseToInr(amountPaise)} · ${note}${reimbursable ? ' · Reimbursable' : ''}`,
          workspaceId: targetWs.id,
          payload: {
            workspaceId: targetWs.id,
            kind,
            amountPaise,
            date: todayKey,
            note,
            reimbursable,
          },
        },
      };
    } catch {
      // Fall through if numeric parse wasn't valid
    }
  }

  // 5. Study Log Intent: "2 ghante react padha", "45 min dsa study"
  const hoursMatch = /(\d+(?:\.\d+)?)\s*(?:ghante|ghanta|hr|hrs|hour|hours)\b/i.exec(lower);
  const minsMatch = /(\d{1,3})\s*(?:min|mins|minute|minutes)\b/i.exec(lower);
  if (/(padha|padhai|study|revised|revision|lecture)/i.test(lower) && (hoursMatch || minsMatch)) {
    const durationMinutes = hoursMatch
      ? Math.max(1, Math.round(Number(hoursMatch[1]) * 60))
      : Math.max(1, Math.round(Number(minsMatch?.[1] ?? 30)));
    const topic =
      clean
        .replace(
          /(\d+(?:\.\d+)?)\s*(?:ghante|ghanta|hr|hrs|hour|hours|min|mins|minute|minutes)/gi,
          ''
        )
        .replace(/\b(padha|padhai|study|aaj|maine|kiya)\b/gi, '')
        .replace(/\s+/g, ' ')
        .trim() || 'Self Study';

    return {
      replyText: `Study session taiyaar hai: ${durationMinutes} min "${topic}". Confirm karo save karne ke liye:`,
      proposedAction: {
        kind: 'log_study',
        title: 'Log Study Session',
        summary: `${durationMinutes} min · ${topic} · ${targetWs.name}`,
        workspaceId: targetWs.id,
        payload: {
          workspaceId: targetWs.id,
          durationMinutes,
          topic,
          date: todayKey,
        },
      },
    };
  }

  // 6. Idea Intent: "idea: ..." or "naya idea ..."
  const ideaMatch = /^(?:idea\s*[:\-]\s*|naya idea\s+)(.+)$/i.exec(clean);
  if (ideaMatch?.[1]) {
    const title = ideaMatch[1].trim();
    return {
      replyText: `Idea Bank me "${title}" save karoon (${targetWs.name})? Confirm karo:`,
      proposedAction: {
        kind: 'create_idea',
        title: 'Save Idea',
        summary: `${targetWs.name} · ${title}`,
        workspaceId: targetWs.id,
        payload: { workspaceId: targetWs.id, title },
      },
    };
  }

  // 7. Note Intent: "note: ..." or "note likho ..."
  const noteMatch = /^(?:note\s*[:\-]\s*|note likho\s+)(.+)$/i.exec(clean);
  if (noteMatch?.[1]) {
    const text = noteMatch[1].trim();
    return {
      replyText: `Notes Vault (${targetWs.name}) me "${text}" save karoon? Confirm karo:`,
      proposedAction: {
        kind: 'create_note',
        title: 'Save Note',
        summary: `${targetWs.name} · ${text}`,
        workspaceId: targetWs.id,
        payload: { workspaceId: targetWs.id, title: text.slice(0, 60), body: text },
      },
    };
  }

  // 8. Default Task Intent (Hinglish parser)
  const parsedTask = parseTaskText(clean, ctx.referenceDate);
  const title = parsedTask.title.trim() || clean;
  return {
    replyText: `Task confirm karo (${targetWs.name}): "${title}"`,
    proposedAction: {
      kind: 'create_task',
      title: 'Create Task',
      summary: `${targetWs.name} · ${title} · ${parsedTask.dayChoice}${parsedTask.timeHHMM ? ` ${parsedTask.timeHHMM}` : ''}${parsedTask.alarmOn ? ' · Alarm' : ''}`,
      workspaceId: targetWs.id,
      payload: {
        workspaceId: targetWs.id,
        title,
        dayChoice: parsedTask.dayChoice,
        dateKey: parsedTask.dateKey,
        timeHHMM: parsedTask.timeHHMM ?? '09:00',
        priority: parsedTask.priority,
        alarmOn: parsedTask.alarmOn,
        repeatRule: parsedTask.repeatRule,
      },
    },
  };
}
