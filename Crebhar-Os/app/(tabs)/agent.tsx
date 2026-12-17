import { useRouter } from 'expo-router';
import { Check, Mic, Send, Settings, Shield, Sparkles, Trash2, X } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';

import { ScreenContainer } from '@/components/ScreenContainer';
import { WorkspaceSwitcher } from '@/components/WorkspaceSwitcher';
import { radius, spacing, typography, useTheme } from '@/core/theme';
import { formatCurrentMonthYYYYMM, formatPaiseToInr } from '@/core/utils/currency';
import { formatLocalDateKey } from '@/core/utils/date';
import { triggerLightHaptic } from '@/core/utils/haptics';
import {
  loadLlmApiKey,
  parseAgentIntent,
  runOptionalLlmQuery,
  useAgentStore,
  type AgentProposedAction,
  type LlmModulePermissions,
} from '@/features/agent';
import { useIdeasStore } from '@/features/ideas';
import { computeWorkspaceMonthSummary, useMoneyStore } from '@/features/money';
import { useNotesStore } from '@/features/notes';
import { useStudyStore } from '@/features/study';
import { partitionTasks, useTasksStore, type DayChipChoice } from '@/features/tasks';
import { useTravelStore } from '@/features/travel';
import { useVaultStore } from '@/features/vault';
import { VoiceCaptureModal } from '@/features/voice';
import { useWorkStore } from '@/features/work';
import { expandWorkspaceIds, useWorkspacesStore } from '@/features/workspaces';

const QUICK_PROMPTS = [
  'Is mahine ka kharcha kitna hai?',
  'Office ka 500 petrol reimbursable',
  'Kal subah 9 baje dentist alarm',
  '2 ghante React Native padha',
  'Idea: Offline bill scanner',
  'Aadhaar dikhao',
] as const;

const PERMISSION_ROWS: { key: keyof LlmModulePermissions; label: string }[] = [
  { key: 'tasks', label: 'Tasks (titles & due times)' },
  { key: 'money', label: 'Money (totals only, no account numbers)' },
  { key: 'study', label: 'Study (subject names & target hours)' },
  { key: 'work', label: 'Work (project titles & status)' },
  { key: 'travel', label: 'Travel (trip titles & dates)' },
  { key: 'vaultMetadata', label: 'Vault Metadata (titles/expiry ONLY, never files)' },
];

export default function AgentScreen() {
  const { colors } = useTheme();
  const router = useRouter();

  const messages = useAgentStore((s) => s.messages);
  const llmConfig = useAgentStore((s) => s.llmConfig);
  const hasApiKey = useAgentStore((s) => s.hasApiKey);
  const appendMessage = useAgentStore((s) => s.appendMessage);
  const markActionConfirmed = useAgentStore((s) => s.markActionConfirmed);
  const clearHistory = useAgentStore((s) => s.clearHistory);
  const updateLlmConfig = useAgentStore((s) => s.updateLlmConfig);
  const updateApiKey = useAgentStore((s) => s.updateApiKey);

  const workspaces = useWorkspacesStore((s) => s.workspaces);
  const selectedWorkspaceId = useWorkspacesStore((s) => s.selectedWorkspaceId);

  const tasks = useTasksStore((s) => s.tasks);
  const addTask = useTasksStore((s) => s.addTask);
  const deleteTask = useTasksStore((s) => s.deleteTask);

  const accounts = useMoneyStore((s) => s.accounts);
  const transactions = useMoneyStore((s) => s.transactions);
  const addTransaction = useMoneyStore((s) => s.addTransaction);

  const documents = useVaultStore((s) => s.documents);
  const subjects = useStudyStore((s) => s.subjects);
  const addSubject = useStudyStore((s) => s.addSubject);
  const logStudySession = useStudyStore((s) => s.logStudySession);
  const addIdea = useIdeasStore((s) => s.addIdea);
  const addNote = useNotesStore((s) => s.addNote);
  const projects = useWorkStore((s) => s.projects);
  const trips = useTravelStore((s) => s.trips);

  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [llmModalOpen, setLlmModalOpen] = useState(false);
  const [apiKeyDraft, setApiKeyDraft] = useState('');

  const expandedIds = useMemo(
    () => expandWorkspaceIds(selectedWorkspaceId, workspaces),
    [selectedWorkspaceId, workspaces]
  );

  const activeWriteWsId = useMemo(() => {
    if (selectedWorkspaceId !== null) return selectedWorkspaceId;
    return workspaces.find((w) => !w.archived)?.id ?? 1;
  }, [selectedWorkspaceId, workspaces]);

  const activeWsName = useMemo(() => {
    if (selectedWorkspaceId === null) return 'All Workspaces';
    return workspaces.find((w) => w.id === selectedWorkspaceId)?.name ?? 'Personal';
  }, [selectedWorkspaceId, workspaces]);

  const currentMonth = formatCurrentMonthYYYYMM();
  const moneySummary = useMemo(
    () => computeWorkspaceMonthSummary(transactions, expandedIds, currentMonth),
    [currentMonth, expandedIds, transactions]
  );
  const tasksSummary = useMemo(
    () => partitionTasks(tasks, new Date(), expandedIds),
    [expandedIds, tasks]
  );

  const handleSend = async (overrideText?: string) => {
    const query = (overrideText ?? input).trim();
    if (!query || busy) return;
    setInput('');
    setBusy(true);
    void triggerLightHaptic();

    const activeMode = llmConfig.enabled && hasApiKey ? 'llm' : 'rules';
    try {
      await appendMessage({ role: 'user', text: query, mode: activeMode });

      if (activeMode === 'llm') {
        const key = await loadLlmApiKey();
        try {
          const llmReply = await runOptionalLlmQuery({
            prompt: query,
            config: llmConfig,
            apiKey: key,
            workspaceId: activeWriteWsId,
            rawContext: {
              permissions: llmConfig.permissions,
              activeWorkspaceName: activeWsName,
              tasks: tasks.slice(0, 12).map((t) => ({
                title: t.title,
                dueAt: t.dueAt,
                doneAt: t.doneAt,
              })),
              moneySummary: {
                incomeInr: formatPaiseToInr(moneySummary.incomePaise),
                expenseInr: formatPaiseToInr(moneySummary.expensePaise),
                pendingReimbInr: formatPaiseToInr(moneySummary.pendingReimbursementPaise),
              },
              studySubjects: subjects.map((s) => ({
                name: s.name,
                targetHours: s.targetHours,
              })),
              workProjects: projects.map((p) => ({ name: p.name, status: p.status })),
              trips: trips.map((tr) => ({
                title: tr.title,
                destination: tr.destination,
                startDate: tr.startDate,
              })),
              vaultDocs: documents.map((d) => ({
                title: d.title,
                docType: d.docType,
                expiryDate: d.expiryDate,
              })),
            },
          });
          await appendMessage({
            role: 'assistant',
            text: llmReply.replyText,
            proposedAction: llmReply.proposedAction,
            mode: 'llm',
          });
          return;
        } catch (err) {
          const fallback = parseAgentIntent(query, {
            workspaces,
            activeWorkspaceId: selectedWorkspaceId,
            docs: documents.map((d) => ({
              id: d.id,
              title: d.title,
              docType: d.docType,
              expiryDate: d.expiryDate,
            })),
            monthExpensePaise: moneySummary.expensePaise,
            monthIncomePaise: moneySummary.incomePaise,
            pendingReimbursementPaise: moneySummary.pendingReimbursementPaise,
            pendingTodayTasksCount: tasksSummary.todayPendingCount,
          });
          await appendMessage({
            role: 'assistant',
            text: `[LLM fallback -> Offline Rules: ${err instanceof Error ? err.message : 'offline'}]\n${fallback.replyText}`,
            proposedAction: fallback.proposedAction,
            mode: 'rules',
          });
          return;
        }
      }

      const parsed = parseAgentIntent(query, {
        workspaces,
        activeWorkspaceId: selectedWorkspaceId,
        docs: documents.map((d) => ({
          id: d.id,
          title: d.title,
          docType: d.docType,
          expiryDate: d.expiryDate,
        })),
        monthExpensePaise: moneySummary.expensePaise,
        monthIncomePaise: moneySummary.incomePaise,
        pendingReimbursementPaise: moneySummary.pendingReimbursementPaise,
        pendingTodayTasksCount: tasksSummary.todayPendingCount,
      });

      await appendMessage({
        role: 'assistant',
        text: parsed.replyText,
        proposedAction: parsed.proposedAction,
        mode: 'rules',
      });
    } finally {
      setBusy(false);
    }
  };

  const performConfirmedAction = async (msgId: number, action: AgentProposedAction) => {
    const p = action.payload;
    const wsId =
      typeof p.workspaceId === 'number' ? p.workspaceId : (action.workspaceId ?? activeWriteWsId);

    if (action.kind === 'create_task') {
      await addTask({
        title: String(p.title ?? action.title),
        dayChoice: (typeof p.dayChoice === 'string' ? p.dayChoice : 'today') as DayChipChoice,
        customDateKey: typeof p.dateKey === 'string' ? p.dateKey : null,
        timeHHMM: typeof p.timeHHMM === 'string' ? p.timeHHMM : '09:00',
        priority: p.priority === 0 || p.priority === 2 ? p.priority : 1,
        alarmOn: Boolean(p.alarmOn),
        repeatRule: typeof p.repeatRule === 'string' ? p.repeatRule : null,
        workspaceId: wsId,
        module: 'agent',
      });
    } else if (action.kind === 'create_transaction') {
      const acc = accounts.find((a) => !a.archived);
      if (!acc) {
        Alert.alert('Account missing', 'Pehle Money me ek account banao.');
        router.push('/money');
        return;
      }
      await addTransaction({
        workspaceId: wsId,
        accountId: acc.id,
        kind: p.kind === 'income' ? 'income' : 'expense',
        amountPaise: Number(p.amountPaise ?? 100),
        date: typeof p.date === 'string' ? p.date : formatLocalDateKey(new Date()),
        note: typeof p.note === 'string' ? p.note : 'Agent entry',
        reimbursable: Boolean(p.reimbursable),
      });
    } else if (action.kind === 'log_study') {
      const topic = String(p.topic ?? 'Study');
      let targetSub = subjects.find((s) => s.name.toLowerCase().includes(topic.toLowerCase()));
      if (!targetSub) {
        targetSub = subjects[0] ?? (await addSubject({ workspaceId: wsId, name: topic }));
      }
      await logStudySession({
        subjectId: targetSub.id,
        durationMinutes: Number(p.durationMinutes ?? 30),
        date: typeof p.date === 'string' ? p.date : formatLocalDateKey(new Date()),
        topic,
      });
    } else if (action.kind === 'create_idea') {
      await addIdea({
        workspaceId: wsId,
        title: String(p.title ?? action.title),
        impact: 4,
        effort: 2,
        cost: 2,
        speed: 4,
        fit: 4,
      });
    } else if (action.kind === 'create_note') {
      await addNote({
        workspaceId: wsId,
        title: String(p.title ?? 'Agent Note'),
        body: String(p.body ?? ''),
      });
    } else if (action.kind === 'open_vault_search') {
      router.push('/vault');
    } else if (action.kind === 'open_print_bundle') {
      const csv = typeof p.docIdsCsv === 'string' ? p.docIdsCsv : '';
      router.push(csv ? { pathname: '/vault/print', params: { docIds: csv } } : '/vault/print');
    } else if (action.kind === 'delete_task' && typeof p.taskId === 'number') {
      await deleteTask(p.taskId);
    }

    markActionConfirmed(msgId);
  };

  const handleConfirmAction = (msgId: number, action: AgentProposedAction) => {
    if (action.destructive) {
      Alert.alert('Double Confirm Destructive Action', action.summary, [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Yes, Execute',
          style: 'destructive',
          onPress: () => void performConfirmedAction(msgId, action),
        },
      ]);
      return;
    }
    void performConfirmedAction(msgId, action);
  };

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <View style={styles.flexOne}>
          <Text style={[styles.eyebrow, { color: colors.mute }]}>
            {llmConfig.enabled && hasApiKey
              ? 'Layer 2: LLM + Privacy Filter'
              : 'Layer 1: 100% Offline Rules'}
          </Text>
          <Text style={[styles.title, { color: colors.ink }]}>Agent</Text>
        </View>
        <Pressable
          onPress={() => setLlmModalOpen(true)}
          style={[styles.iconPill, { backgroundColor: colors.card, borderColor: colors.line }]}
        >
          <Settings size={16} color={colors.accent} />
          <Text style={[styles.captionStrong, { color: colors.ink }]}>
            {llmConfig.enabled ? 'LLM ON' : 'Offline'}
          </Text>
        </Pressable>
        <Pressable
          onPress={() =>
            Alert.alert('Clear Chat', 'Agent chat history clear karein?', [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Clear', style: 'destructive', onPress: () => void clearHistory() },
            ])
          }
          style={[styles.iconBtn, { backgroundColor: colors.card, borderColor: colors.line }]}
        >
          <Trash2 size={16} color={colors.mute} />
        </Pressable>
      </View>

      <WorkspaceSwitcher />

      {/* Quick Prompts */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.quickBar}
        contentContainerStyle={styles.quickContent}
      >
        {QUICK_PROMPTS.map((q) => (
          <Pressable
            key={q}
            onPress={() => void handleSend(q)}
            style={[styles.quickChip, { backgroundColor: colors.card, borderColor: colors.line }]}
          >
            <Text style={[styles.caption, { color: colors.ink }]}>{q}</Text>
          </Pressable>
        ))}
      </ScrollView>

      {/* Messages */}
      <View style={styles.chatList}>
        {messages.length === 0 ? (
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
            <Sparkles size={26} color={colors.accent} />
            <Text style={[styles.cardTitle, { color: colors.ink }]}>
              Namaste! Main Crebhar Agent hoon
            </Text>
            <Text style={[styles.body, { color: colors.mute }]}>
              Hinglish me kuch bhi bolo ya type karo: tasks + alarms, office petrol reimbursable,
              study hours, ideas, vault search ya A4 print! Har write se pehle Confirm Card aayega.
            </Text>
          </View>
        ) : (
          messages.map((m) => (
            <View
              key={m.id}
              style={[
                styles.msgBubble,
                m.role === 'user' ? styles.userBubble : styles.botBubble,
                {
                  backgroundColor: m.role === 'user' ? colors.accent : colors.card,
                  borderColor: colors.line,
                },
              ]}
            >
              <Text
                style={[styles.body, { color: m.role === 'user' ? colors.onAccent : colors.ink }]}
              >
                {m.text}
              </Text>
              {m.proposedAction ? (
                <View
                  style={[
                    styles.confirmCard,
                    { backgroundColor: colors.bg, borderColor: colors.line },
                  ]}
                >
                  <Text style={[styles.captionStrong, { color: colors.accent }]}>
                    {m.proposedAction.title}
                  </Text>
                  <Text style={[styles.caption, { color: colors.mute }]}>
                    {m.proposedAction.summary}
                  </Text>
                  <Pressable
                    disabled={m.proposedAction.confirmed}
                    onPress={() => handleConfirmAction(m.id, m.proposedAction!)}
                    style={[
                      styles.confirmBtn,
                      {
                        backgroundColor: m.proposedAction.confirmed ? colors.ok : colors.accent,
                      },
                    ]}
                  >
                    <Check size={14} color={colors.onAccent} />
                    <Text style={[styles.captionStrong, { color: colors.onAccent }]}>
                      {m.proposedAction.confirmed ? 'Executed ✓' : 'Confirm & Run'}
                    </Text>
                  </Pressable>
                </View>
              ) : null}
            </View>
          ))
        )}
      </View>

      {/* Input Composer */}
      <View style={[styles.composer, { backgroundColor: colors.card, borderColor: colors.line }]}>
        <Pressable
          onPress={() => setVoiceOpen(true)}
          style={[styles.micCircle, { backgroundColor: colors.accentTint }]}
          accessibilityLabel="Voice input"
        >
          <Mic size={18} color={colors.accent} />
        </Pressable>
        <TextInput
          value={input}
          onChangeText={setInput}
          placeholder="Bolo ya likho... (e.g. Office ka 500 petrol)"
          placeholderTextColor={colors.mute}
          onSubmitEditing={() => void handleSend()}
          style={[styles.composerInput, { color: colors.ink }]}
        />
        <Pressable
          disabled={busy || !input.trim()}
          onPress={() => void handleSend()}
          style={[
            styles.sendCircle,
            { backgroundColor: input.trim() ? colors.accent : colors.line },
          ]}
        >
          <Send size={16} color={colors.onAccent} />
        </Pressable>
      </View>

      <VoiceCaptureModal
        visible={voiceOpen}
        onClose={() => setVoiceOpen(false)}
        onConfirm={(s) => {
          void handleSend(s.rawText);
        }}
      />

      {/* Layer 2 Optional LLM + Strict Privacy Settings Modal */}
      <Modal
        visible={llmModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setLlmModalOpen(false)}
      >
        <View style={[styles.backdrop, { backgroundColor: colors.veil }]}>
          <View
            style={[styles.modalCard, { backgroundColor: colors.card, borderColor: colors.line }]}
          >
            <View style={styles.rowBetween}>
              <View style={styles.rowGap}>
                <Shield size={18} color={colors.ok} />
                <Text style={[styles.cardTitle, { color: colors.ink }]}>Optional LLM Mode</Text>
              </View>
              <Pressable onPress={() => setLlmModalOpen(false)}>
                <X size={20} color={colors.ink} />
              </Pressable>
            </View>

            <ScrollView style={styles.modalScroll} contentContainerStyle={styles.stackSm}>
              <View style={styles.rowBetween}>
                <View style={styles.flexOne}>
                  <Text style={[styles.bodyStrong, { color: colors.ink }]}>
                    Enable External LLM
                  </Text>
                  <Text style={[styles.caption, { color: colors.mute }]}>
                    Default OFF. Key sirf SecureStore me rehti hai; raw docs/PIN/numbers kabhi nahi
                    bheje jaate.
                  </Text>
                </View>
                <Switch
                  value={llmConfig.enabled}
                  onValueChange={(enabled) => void updateLlmConfig({ ...llmConfig, enabled })}
                />
              </View>

              <TextInput
                value={apiKeyDraft}
                onChangeText={setApiKeyDraft}
                secureTextEntry
                placeholder={
                  hasApiKey ? 'API Key saved (type new to replace)' : 'Paste OpenAI/LLM API Key'
                }
                placeholderTextColor={colors.mute}
                style={[styles.modalInput, { color: colors.ink, borderColor: colors.line }]}
              />
              <Pressable
                onPress={() => {
                  void updateApiKey(apiKeyDraft).then(() => {
                    setApiKeyDraft('');
                    Alert.alert('Saved', 'API key SecureStore me update ho gayi.');
                  });
                }}
                style={[styles.smallBtn, { backgroundColor: colors.accentTint }]}
              >
                <Text style={[styles.captionStrong, { color: colors.accent }]}>
                  {hasApiKey ? 'Update / Clear Key' : 'Save Key to SecureStore'}
                </Text>
              </Pressable>

              <Text style={[styles.captionStrong, { color: colors.mute }]}>
                Module Permissions (kya LLM padh sakta hai):
              </Text>
              {PERMISSION_ROWS.map((row) => (
                <View key={row.key} style={styles.rowBetween}>
                  <Text style={[styles.caption, { color: colors.ink, flex: 1 }]}>{row.label}</Text>
                  <Switch
                    value={llmConfig.permissions[row.key]}
                    onValueChange={(val) =>
                      void updateLlmConfig({
                        ...llmConfig,
                        permissions: { ...llmConfig.permissions, [row.key]: val },
                      })
                    }
                  />
                </View>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  flexOne: { flex: 1 },
  eyebrow: { ...typography.caption },
  title: { ...typography.largeTitle },
  iconPill: {
    minHeight: 36,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickBar: { maxHeight: 40, marginBottom: spacing.sm },
  quickContent: { gap: spacing.xs, alignItems: 'center' },
  quickChip: {
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
  },
  chatList: { gap: spacing.sm, marginBottom: spacing.md },
  card: {
    borderRadius: radius.card,
    borderWidth: 1,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  cardTitle: { ...typography.title2 },
  body: { ...typography.body },
  bodyStrong: { ...typography.bodyStrong },
  caption: { ...typography.caption },
  captionStrong: { ...typography.caption, fontWeight: '600' },
  msgBubble: {
    borderRadius: radius.card,
    borderWidth: 1,
    padding: spacing.md,
    gap: spacing.sm,
    maxWidth: '90%',
  },
  userBubble: { alignSelf: 'flex-end' },
  botBubble: { alignSelf: 'flex-start' },
  confirmCard: {
    borderWidth: 1,
    borderRadius: radius.sm,
    padding: spacing.sm,
    gap: 4,
  },
  confirmBtn: {
    minHeight: 34,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    marginTop: 4,
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    borderWidth: 1,
    borderRadius: radius.pill,
    padding: 6,
    marginBottom: spacing.xl,
  },
  micCircle: {
    width: 38,
    height: 38,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  composerInput: {
    flex: 1,
    minHeight: 38,
    paddingHorizontal: spacing.sm,
    ...typography.body,
  },
  sendCircle: {
    width: 38,
    height: 38,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backdrop: { flex: 1, justifyContent: 'center', padding: spacing.lg },
  modalCard: {
    borderRadius: radius.card,
    borderWidth: 1,
    padding: spacing.lg,
    gap: spacing.md,
    maxHeight: '85%',
  },
  modalScroll: { maxHeight: 400 },
  stackSm: { gap: spacing.sm },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  rowGap: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  modalInput: {
    minHeight: 42,
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    ...typography.body,
  },
  smallBtn: {
    minHeight: 38,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
