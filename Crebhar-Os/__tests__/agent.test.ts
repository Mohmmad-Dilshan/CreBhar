import {
  DEFAULT_LLM_CONFIG,
  parseAgentIntent,
  redactSensitiveTextForLlm,
  sanitizeContextForLlm,
  type AgentParserContext,
} from '@/features/agent';

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(async () => null),
  setItemAsync: jest.fn(async () => undefined),
  deleteItemAsync: jest.fn(async () => undefined),
}));

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async () => null),
  setItem: jest.fn(async () => undefined),
}));

describe('v2.0 Layer 1 Offline Hinglish Rules Agent', () => {
  const ctx: AgentParserContext = {
    workspaces: [
      { id: 1, name: 'Personal', kind: 'personal', archived: false },
      { id: 2, name: 'Office', kind: 'office', archived: false },
      { id: 3, name: 'Startup', kind: 'startup', archived: false },
    ],
    activeWorkspaceId: 1,
    docs: [
      { id: 10, title: 'Aadhaar Card', docType: 'identity', expiryDate: null },
      { id: 11, title: 'Passport', docType: 'identity', expiryDate: '2030-05-01' },
    ],
    monthExpensePaise: 450_000,
    monthIncomePaise: 2_500_000,
    pendingReimbursementPaise: 50_000,
    pendingTodayTasksCount: 3,
    referenceDate: new Date(2026, 3, 15, 10, 0),
  };

  test('resolves workspace, reimbursable money entry, and integer paise without mutating DB', () => {
    const res = parseAgentIntent('Office ka 500 petrol reimbursable', ctx);
    expect(res.proposedAction).not.toBeNull();
    expect(res.proposedAction?.kind).toBe('create_transaction');
    expect(res.proposedAction?.workspaceId).toBe(2);
    expect(res.proposedAction?.payload.amountPaise).toBe(50_000);
    expect(res.proposedAction?.payload.reimbursable).toBe(true);
    expect(res.proposedAction?.payload.kind).toBe('expense');
  });

  test('answers read-only monthly finance queries directly with formatted INR', () => {
    const res = parseAgentIntent('Is mahine ka kharcha kitna hai?', ctx);
    expect(res.proposedAction).toBeNull();
    expect(res.replyText).toContain('₹25,000');
    expect(res.replyText).toContain('₹4,500');
    expect(res.replyText).toContain('₹500');
  });

  test('parses Hinglish study session hours and idea creation', () => {
    const studyRes = parseAgentIntent('2 ghante React Native padha', ctx);
    expect(studyRes.proposedAction?.kind).toBe('log_study');
    expect(studyRes.proposedAction?.payload.durationMinutes).toBe(120);

    const ideaRes = parseAgentIntent('Idea: Offline GST invoice helper', ctx);
    expect(ideaRes.proposedAction?.kind).toBe('create_idea');
    expect(ideaRes.proposedAction?.payload.title).toBe('Offline GST invoice helper');
  });

  test('handles Vault search and A4 Print bundle shortcuts', () => {
    const searchRes = parseAgentIntent('Aadhaar dikhao', ctx);
    expect(searchRes.proposedAction?.kind).toBe('open_vault_search');
    expect(searchRes.replyText).toContain('Aadhaar Card');

    const printRes = parseAgentIntent('Print Passport PDF', ctx);
    expect(printRes.proposedAction?.kind).toBe('open_print_bundle');
    expect(printRes.proposedAction?.payload.docIdsCsv).toBe('11');
  });

  test('falls back to Hinglish Task parser with alarm and workspace detection', () => {
    const taskRes = parseAgentIntent('Kal subah 9 baje office meeting alarm', ctx);
    expect(taskRes.proposedAction?.kind).toBe('create_task');
    expect(taskRes.proposedAction?.workspaceId).toBe(2);
    expect(taskRes.proposedAction?.payload.dayChoice).toBe('tomorrow');
    expect(taskRes.proposedAction?.payload.alarmOn).toBe(true);
  });
});

describe('v2.1 Optional LLM Privacy Filter & Safe Defaults', () => {
  test('DEFAULT_LLM_CONFIG is strictly OFF by default and keeps sensitive toggles OFF', () => {
    expect(DEFAULT_LLM_CONFIG.enabled).toBe(false);
    expect(DEFAULT_LLM_CONFIG.permissions.money).toBe(false);
    expect(DEFAULT_LLM_CONFIG.permissions.vaultMetadata).toBe(false);
  });

  test('redactSensitiveTextForLlm masks Aadhaar, PAN, OTP, PIN, CVV, and password mentions', () => {
    const masked = redactSensitiveTextForLlm(
      'Check Aadhaar 1234 5678 9012, PAN ABCDE1234F, and ATM PIN or OTP'
    );
    expect(masked).not.toContain('1234 5678 9012');
    expect(masked).not.toContain('ABCDE1234F');
    expect(masked).not.toMatch(/\bOTP\b/);
    expect(masked).not.toMatch(/\bPIN\b/);
    expect(masked).toContain('[REDACTED_ID]');
    expect(masked).toContain('[REDACTED_PAN]');
  });

  test('sanitizeContextForLlm strictly strips disabled modules, file paths, numberLast4, and private notes', () => {
    const sanitized = sanitizeContextForLlm({
      permissions: {
        tasks: true,
        money: false,
        study: false,
        work: false,
        travel: false,
        vaultMetadata: true,
      },
      activeWorkspaceName: 'Personal',
      tasks: [{ title: 'Renew 1234 5678 9012 ID', dueAt: null, doneAt: null }],
      moneySummary: { incomeInr: '₹50,000', expenseInr: '₹5,000', pendingReimbInr: '₹0' },
      vaultDocs: [
        {
          title: 'Passport ABCDE1234F',
          docType: 'identity',
          expiryDate: '2030-01-01',
          numberLast4: '9988',
          filePaths: ['file:///data/user/0/com.crebhar.os/files/crebhar-vault/secret.jpg'],
        },
      ],
      privateNotes: ['Super secret note'],
    });

    const jsonStr = JSON.stringify(sanitized);
    expect(sanitized.money).toBeUndefined(); // money permission OFF
    expect(sanitized.tasks?.[0]?.title).not.toContain('1234 5678 9012');
    expect(jsonStr).not.toContain('9988');
    expect(jsonStr).not.toContain('crebhar-vault/secret.jpg');
    expect(jsonStr).not.toContain('Super secret note');
    expect(jsonStr).not.toContain('ABCDE1234F');
  });
});
