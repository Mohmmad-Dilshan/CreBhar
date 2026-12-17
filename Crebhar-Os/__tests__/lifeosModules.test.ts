import {
  CHECKLIST_TEMPLATES,
  computeChecklistSummary,
  evaluateChecklistDocReadiness,
  type Checklist,
  type ChecklistItem,
  type VaultDocMetadataLike,
} from '@/features/checklists';
import {
  computeIdeaScore,
  filterIdeasByWorkspaces,
  formatVerdictLabel,
  getEffectiveIdeaVerdict,
  type Idea,
} from '@/features/ideas';
import { assertSafeNoteText, filterNotes, parseTagsInput, type NoteItem } from '@/features/notes';

describe('v0.9 Idea Bank scoring formula', () => {
  test('boundary inputs and MODULES-LIFEOS thresholds (>=70 build_now, 50-69 later, <50 park)', () => {
    // Max positive (5,5,5) + Min effort/cost (1,1) -> 100
    const best = computeIdeaScore({ impact: 5, fit: 5, speed: 5, effort: 1, cost: 1 });
    expect(best.score).toBe(100);
    expect(best.verdict).toBe('build_now');
    expect(formatVerdictLabel(best.verdict)).toBe('Build now');

    // Worst positive (1,1,1) + Max effort/cost (5,5) -> min score (14)
    const worst = computeIdeaScore({ impact: 1, fit: 1, speed: 1, effort: 5, cost: 5 });
    expect(worst.score).toBe(14);
    expect(worst.verdict).toBe('park');
    expect(formatVerdictLabel(worst.verdict)).toBe('Park / Drop');

    // Moderate (3,3,3, effort=3, cost=2) -> pos=21, neg=8 -> 70*(0.6) + 30*(7/12)=42+18=60 ('later')
    const mid = computeIdeaScore({ impact: 3, fit: 3, speed: 3, effort: 3, cost: 2 });
    expect(mid.score).toBe(60);
    expect(mid.verdict).toBe('later');
    expect(formatVerdictLabel(mid.verdict)).toBe('Later');
  });

  test('verdictOverride and workspace filtering work accurately', () => {
    const sample: Idea[] = [
      {
        id: 1,
        workspaceId: 4,
        title: 'AI Reel Caption Tool',
        problem: null,
        audience: null,
        impact: 3,
        effort: 3,
        cost: 2,
        speed: 3,
        fit: 3,
        score: 60,
        verdict: 'later',
        verdictOverride: 'build_now',
        notes: null,
        status: 'raw',
        createdAt: '2026-04-01',
        updatedAt: '2026-04-01',
      },
      {
        id: 2,
        workspaceId: 1,
        title: 'Home Shelf',
        problem: null,
        audience: null,
        impact: 2,
        effort: 3,
        cost: 3,
        speed: 2,
        fit: 2,
        score: 45,
        verdict: 'park',
        verdictOverride: null,
        notes: null,
        status: 'raw',
        createdAt: '2026-04-01',
        updatedAt: '2026-04-01',
      },
    ];

    expect(getEffectiveIdeaVerdict(sample[0]!)).toBe('build_now');
    expect(filterIdeasByWorkspaces(sample, [4]).map((i) => i.id)).toEqual([1]);
  });
});

describe('v0.9 Notes Vault filtering, private lock gating & secret guard', () => {
  const sampleNotes: NoteItem[] = [
    {
      id: 1,
      workspaceId: 1,
      folder: 'General',
      title: 'Grocery SOP',
      body: 'Doodh, sabzi, atta',
      tags: ['home', 'daily'],
      pinned: false,
      isPrivate: false,
      createdAt: '2026-04-01',
      updatedAt: '2026-04-02',
    },
    {
      id: 2,
      workspaceId: 1,
      folder: 'Private',
      title: 'Personal Journal',
      body: 'Q2 reflection',
      tags: ['journal'],
      pinned: true,
      isPrivate: true,
      createdAt: '2026-04-01',
      updatedAt: '2026-04-03',
    },
    {
      id: 3,
      workspaceId: 2,
      folder: 'Snippets',
      title: 'Deploy Script',
      body: 'eas build -p android',
      tags: ['cli'],
      pinned: true,
      isPrivate: false,
      createdAt: '2026-04-01',
      updatedAt: '2026-04-04',
    },
  ];

  test('omits private notes until includePrivateUnlocked is true and puts pinned first', () => {
    const locked = filterNotes(sampleNotes, {
      workspaceIds: null,
      includePrivateUnlocked: false,
    });
    expect(locked.map((n) => n.id)).toEqual([3, 1]);

    const unlocked = filterNotes(sampleNotes, {
      workspaceIds: [1],
      includePrivateUnlocked: true,
    });
    expect(unlocked.map((n) => n.id)).toEqual([2, 1]);

    const searched = filterNotes(sampleNotes, {
      workspaceIds: null,
      query: 'eas build',
      includePrivateUnlocked: false,
    });
    expect(searched.map((n) => n.id)).toEqual([3]);
  });

  test('assertSafeNoteText blocks banking/password/OTP/CVV secrets', () => {
    expect(() => assertSafeNoteText('My Bank UPI PIN 1234', '')).toThrow(/Security rule/i);
    expect(() => assertSafeNoteText('Server note', 'Save password: abc')).toThrow(/Security rule/i);
    expect(() => assertSafeNoteText('Shopping List', 'Pin on fridge')).not.toThrow();
  });

  test('parseTagsInput deduplicates and limits cleanly', () => {
    expect(parseTagsInput(' react, sql , react , expo ')).toEqual(['react', 'sql', 'expo']);
  });
});

describe('v0.9 Document Checklists readiness & bundle aggregation', () => {
  test('provides built-in Job, KYC, Travel, and Admission templates', () => {
    expect(CHECKLIST_TEMPLATES.map((t) => t.kind)).toEqual(['job', 'kyc', 'travel', 'admission']);
    expect(CHECKLIST_TEMPLATES[0]!.items.length).toBeGreaterThanOrEqual(5);
  });

  test('evaluates expired, expiring soon, ready, and missing docs cleanly', () => {
    const ref = new Date(2026, 3, 15); // 2026-04-15
    const docs: VaultDocMetadataLike[] = [
      { id: 10, title: 'Passport', expiryDate: '2026-04-01' }, // expired
      { id: 11, title: 'Insurance', expiryDate: '2026-05-10' }, // 25 days -> expiring_soon
      { id: 12, title: 'PAN Card', expiryDate: null }, // ready
    ];

    const cl: Checklist = {
      id: 1,
      workspaceId: 1,
      title: 'Travel',
      templateKind: 'travel',
      createdAt: '2026-04-01',
      updatedAt: '2026-04-01',
    };

    const items: ChecklistItem[] = [
      { id: 1, checklistId: 1, title: 'Passport', done: true, documentId: 10, sortOrder: 0 },
      { id: 2, checklistId: 1, title: 'Insurance', done: true, documentId: 11, sortOrder: 1 },
      { id: 3, checklistId: 1, title: 'PAN', done: false, documentId: 12, sortOrder: 2 },
      { id: 4, checklistId: 1, title: 'Ticket', done: false, documentId: null, sortOrder: 3 },
    ];

    expect(evaluateChecklistDocReadiness(items[0]!, docs, ref).state).toBe('expired');
    expect(evaluateChecklistDocReadiness(items[1]!, docs, ref).state).toBe('expiring_soon');
    expect(evaluateChecklistDocReadiness(items[2]!, docs, ref).state).toBe('ready');
    expect(evaluateChecklistDocReadiness(items[3]!, docs, ref).state).toBe('unlinked');

    const summary = computeChecklistSummary(cl, items, docs, ref);
    expect(summary.doneCount).toBe(2);
    expect(summary.totalCount).toBe(4);
    expect(summary.expiredCount).toBe(1);
    expect(summary.warningCount).toBe(1);
    expect(summary.linkedDocIds).toEqual([10, 11, 12]);
  });
});
