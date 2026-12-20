import { useRouter } from 'expo-router';
import { Check, Mic, Send, Settings, Shield, Trash2 } from 'lucide-react-native';
import { useMemo, useRef, useState, type ComponentRef } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { CrebharMascot } from '@/components/CrebharMascot';
import { AppHeader, ConfirmSheet, EmptyState, FormSheet, InlineBanner } from '@/components/ui';
import { WorkspaceSwitcher } from '@/components/WorkspaceSwitcher';
import { useI18n } from '@/core/i18n';
import { radius, spacing, typography, useTheme } from '@/core/theme';
import { formatCurrentMonthYYYYMM, formatPaiseToInr } from '@/core/utils/currency';
import { formatLocalDateKey } from '@/core/utils/date';
import { triggerLightHaptic } from '@/core/utils/haptics';
import {
  getProviderPreset,
  inferProviderFromKey,
  LLM_PROVIDERS,
  loadLlmApiKey,
  parseAgentIntent,
  runOptionalLlmQuery,
  testLlmConnection,
  useAgentStore,
  type AgentProposedAction,
  type LlmModulePermissions,
  type LlmProviderId,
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
  const { t } = useI18n();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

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
  const showToast = useTasksStore((s) => s.showToast);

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
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);
  const [destructivePending, setDestructivePending] = useState<{
    msgId: number;
    action: AgentProposedAction;
  } | null>(null);
  const [apiKeyDraft, setApiKeyDraft] = useState('');
  const [providerDraft, setProviderDraft] = useState<LlmProviderId>(llmConfig.provider ?? 'gemini');
  const [modelDraft, setModelDraft] = useState(llmConfig.model);
  const [endpointDraft, setEndpointDraft] = useState(llmConfig.endpointUrl);
  const [testingKey, setTestingKey] = useState(false);
  const [llmFormMsg, setLlmFormMsg] = useState<{ tone: 'error' | 'success'; text: string } | null>(
    null
  );
  const [removeKeyConfirmOpen, setRemoveKeyConfirmOpen] = useState(false);
  const [banner, setBanner] = useState<{ tone: 'error' | 'success' | 'info'; text: string } | null>(
    null
  );

  const openLlmSettings = () => {
    setProviderDraft(llmConfig.provider ?? 'gemini');
    setModelDraft(llmConfig.model);
    setEndpointDraft(llmConfig.endpointUrl);
    setLlmFormMsg(null);
    setLlmModalOpen(true);
  };

  const handleSelectProvider = (pid: LlmProviderId) => {
    setProviderDraft(pid);
    setLlmFormMsg(null);
    const preset = getProviderPreset(pid);
    if (pid !== 'custom') {
      setEndpointDraft(preset.endpointUrl);
      setModelDraft(preset.defaultModel);
    }
  };

  const handleTestAndSaveKey = async () => {
    if (testingKey) return;
    setLlmFormMsg(null);
    setTestingKey(true);
    try {
      const keyToTest = apiKeyDraft.trim() || (hasApiKey ? await loadLlmApiKey() : '');
      const inferred = inferProviderFromKey(keyToTest);
      const effectiveProvider = providerDraft === 'custom' ? 'custom' : (inferred ?? providerDraft);
      const preset = getProviderPreset(effectiveProvider);
      const effectiveEndpoint =
        effectiveProvider === 'custom'
          ? endpointDraft.trim()
          : endpointDraft.trim() || preset.endpointUrl;
      const effectiveModel = modelDraft.trim() || preset.defaultModel || llmConfig.model;

      if (inferred && inferred !== providerDraft && providerDraft !== 'custom') {
        setProviderDraft(inferred);
        setEndpointDraft(preset.endpointUrl);
        setModelDraft(preset.defaultModel);
      }

      const result = await testLlmConnection({
        endpointUrl:
          inferred && inferred !== providerDraft && providerDraft !== 'custom'
            ? preset.endpointUrl
            : effectiveEndpoint,
        model:
          inferred && inferred !== providerDraft && providerDraft !== 'custom'
            ? preset.defaultModel
            : effectiveModel,
        apiKey: keyToTest,
      });

      if (!result.ok) {
        setLlmFormMsg({ tone: 'error', text: result.message });
        return;
      }

      if (apiKeyDraft.trim()) {
        await updateApiKey(apiKeyDraft.trim());
      }
      await updateLlmConfig({
        ...llmConfig,
        enabled: true,
        provider: effectiveProvider,
        endpointUrl:
          inferred && inferred !== providerDraft && providerDraft !== 'custom'
            ? preset.endpointUrl
            : effectiveEndpoint,
        model:
          inferred && inferred !== providerDraft && providerDraft !== 'custom'
            ? preset.defaultModel
            : effectiveModel,
      });
      setApiKeyDraft('');
      setLlmFormMsg({ tone: 'success', text: result.message });
      setBanner({ tone: 'success', text: result.message });
    } finally {
      setTestingKey(false);
    }
  };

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
    setBanner(null);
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
              tasks: tasks.slice(0, 12).map((item) => ({
                title: item.title,
                dueAt: item.dueAt,
                doneAt: item.doneAt,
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
            text: `[Offline fallback: ${err instanceof Error ? err.message : 'unavailable'}]\n${fallback.replyText}`,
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
    } catch (err) {
      setBanner({
        tone: 'error',
        text: err instanceof Error ? err.message : 'Could not process your message.',
      });
    } finally {
      setBusy(false);
    }
  };

  const performConfirmedAction = async (msgId: number, action: AgentProposedAction) => {
    const p = action.payload;
    const wsId =
      typeof p.workspaceId === 'number' ? p.workspaceId : (action.workspaceId ?? activeWriteWsId);

    try {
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
          setBanner({ tone: 'info', text: 'Create an account in Money first.' });
          router.push('/money');
          return;
        }
        await addTransaction({
          workspaceId: wsId,
          accountId: acc.id,
          kind: p.kind === 'income' ? 'income' : 'expense',
          amountPaise: Number(p.amountPaise ?? 100),
          date: typeof p.date === 'string' ? p.date : formatLocalDateKey(new Date()),
          note: typeof p.note === 'string' ? p.note : 'Assistant entry',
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
          title: String(p.title ?? 'Assistant Note'),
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

      await markActionConfirmed(msgId);
      showToast(t('agent_executed'));
    } catch (err) {
      setBanner({
        tone: 'error',
        text: err instanceof Error ? err.message : 'Action could not be completed.',
      });
    }
  };

  const handleConfirmAction = (msgId: number, action: AgentProposedAction) => {
    if (action.destructive) {
      setDestructivePending({ msgId, action });
      return;
    }
    void performConfirmedAction(msgId, action);
  };

  const tabBarClearance = 82 + Math.max(insets.bottom, spacing.sm);

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[styles.safe, { backgroundColor: colors.bg }]}
    >
      <KeyboardAvoidingView
        style={styles.flexOne}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.topPad}>
          <AppHeader
            showBack={false}
            subtitle={
              llmConfig.enabled && hasApiKey ? t('agent_mode_llm') : t('agent_mode_offline')
            }
            title={t('agent_title')}
            rightSlot={
              <>
                <Pressable
                  onPress={openLlmSettings}
                  hitSlop={6}
                  style={[
                    styles.iconPill,
                    { backgroundColor: colors.card, borderColor: colors.line },
                  ]}
                >
                  <Settings size={15} color={colors.accent} />
                  <Text style={[styles.captionStrong, { color: colors.ink }]}>
                    {llmConfig.enabled && hasApiKey
                      ? llmConfig.provider?.toUpperCase() || 'AI'
                      : 'Local'}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setClearConfirmOpen(true)}
                  hitSlop={6}
                  accessibilityLabel={t('agent_clear_title')}
                  style={[
                    styles.iconBtn,
                    { backgroundColor: colors.card, borderColor: colors.line },
                  ]}
                >
                  <Trash2 size={16} color={colors.mute} />
                </Pressable>
              </>
            }
          />

          <InlineBanner
            tone={banner?.tone}
            message={banner?.text ?? null}
            onDismiss={() => setBanner(null)}
          />

          <WorkspaceSwitcher />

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
                style={[
                  styles.quickChip,
                  { backgroundColor: colors.card, borderColor: colors.line },
                ]}
              >
                <Text style={[styles.caption, { color: colors.ink }]}>{q}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>

        <ScrollView
          ref={scrollRef}
          style={styles.flexOne}
          contentContainerStyle={styles.chatScrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
        >
          <View style={styles.chatList}>
            {messages.length === 0 ? (
              <EmptyState
                icon={<CrebharMascot size={46} mood={busy ? 'thinking' : 'happy'} />}
                title={t('agent_empty_title')}
                description={t('agent_empty_body')}
              />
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
                    style={[
                      styles.body,
                      { color: m.role === 'user' ? colors.onAccent : colors.ink },
                    ]}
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
                          {m.proposedAction.confirmed
                            ? t('agent_executed')
                            : t('agent_confirm_run')}
                        </Text>
                      </Pressable>
                    </View>
                  ) : null}
                </View>
              ))
            )}
          </View>
        </ScrollView>

        <View style={[styles.composerWrap, { paddingBottom: tabBarClearance }]}>
          <View
            style={[styles.composer, { backgroundColor: colors.card, borderColor: colors.line }]}
          >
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
              placeholder={t('agent_input_placeholder')}
              placeholderTextColor={colors.mute}
              returnKeyType="send"
              onSubmitEditing={() => void handleSend()}
              style={[styles.composerInput, { color: colors.ink }]}
            />
            <Pressable
              disabled={busy || !input.trim()}
              onPress={() => void handleSend()}
              accessibilityLabel="Send message"
              style={[
                styles.sendCircle,
                { backgroundColor: input.trim() ? colors.accent : colors.line },
              ]}
            >
              {busy ? (
                <ActivityIndicator size="small" color={colors.onAccent} />
              ) : (
                <Send size={16} color={colors.onAccent} />
              )}
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>

      <VoiceCaptureModal
        visible={voiceOpen}
        onClose={() => setVoiceOpen(false)}
        onConfirm={(s) => {
          void handleSend(s.rawText);
        }}
      />

      <FormSheet
        visible={llmModalOpen}
        title="AI Provider & Key"
        onClose={() => setLlmModalOpen(false)}
        cancelLabel={t('common_close')}
        errorText={llmFormMsg?.tone === 'error' ? llmFormMsg.text : null}
      >
        {llmFormMsg?.tone === 'success' ? (
          <Text style={[styles.captionStrong, { color: colors.ok, textAlign: 'center' }]}>
            {llmFormMsg.text}
          </Text>
        ) : null}

        <View style={styles.rowBetween}>
          <View style={styles.rowGap}>
            <Shield size={18} color={colors.ok} />
            <Text style={[styles.bodyStrong, { color: colors.ink }]}>Use External AI</Text>
          </View>
          <Switch
            value={llmConfig.enabled}
            onValueChange={(enabled) => void updateLlmConfig({ ...llmConfig, enabled })}
            trackColor={{ false: colors.line, true: colors.accent }}
          />
        </View>
        <Text style={[styles.caption, { color: colors.mute }]}>
          Key stays encrypted in SecureStore. Vault files, IDs, and private notes are never sent.
          Without a key, offline rules still work cleanly.
        </Text>

        <Text style={[styles.captionStrong, { color: colors.mute, marginTop: spacing.xs }]}>
          Provider
        </Text>
        <View style={styles.providerRow}>
          {LLM_PROVIDERS.map((p) => {
            const active = providerDraft === p.id;
            return (
              <Pressable
                key={p.id}
                onPress={() => handleSelectProvider(p.id)}
                style={[
                  styles.providerChip,
                  {
                    backgroundColor: active ? colors.accent : colors.bg,
                    borderColor: active ? colors.accent : colors.line,
                  },
                ]}
              >
                <Text
                  style={[styles.captionStrong, { color: active ? colors.onAccent : colors.ink }]}
                >
                  {p.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <TextInput
          value={apiKeyDraft}
          onChangeText={(val) => {
            setApiKeyDraft(val);
            const guessed = inferProviderFromKey(val);
            if (guessed && guessed !== providerDraft && providerDraft !== 'custom') {
              const preset = getProviderPreset(guessed);
              setProviderDraft(guessed);
              setEndpointDraft(preset.endpointUrl);
              setModelDraft(preset.defaultModel);
            }
          }}
          autoCapitalize="none"
          autoCorrect={false}
          secureTextEntry
          placeholder={
            hasApiKey
              ? 'Key saved (paste new key to replace)'
              : getProviderPreset(providerDraft).keyHint
          }
          placeholderTextColor={colors.mute}
          style={[
            styles.modalInput,
            { color: colors.ink, borderColor: colors.line, backgroundColor: colors.bg },
          ]}
        />

        <TextInput
          value={modelDraft}
          onChangeText={setModelDraft}
          autoCapitalize="none"
          autoCorrect={false}
          placeholder="Model name (e.g. gemini-2.0-flash, gpt-4o-mini)"
          placeholderTextColor={colors.mute}
          style={[
            styles.modalInput,
            { color: colors.ink, borderColor: colors.line, backgroundColor: colors.bg },
          ]}
        />

        {providerDraft === 'custom' ? (
          <TextInput
            value={endpointDraft}
            onChangeText={setEndpointDraft}
            autoCapitalize="none"
            autoCorrect={false}
            placeholder="https://your-endpoint/v1/chat/completions"
            placeholderTextColor={colors.mute}
            style={[
              styles.modalInput,
              { color: colors.ink, borderColor: colors.line, backgroundColor: colors.bg },
            ]}
          />
        ) : null}

        <Pressable
          disabled={testingKey}
          onPress={() => void handleTestAndSaveKey()}
          style={[
            styles.smallBtn,
            { backgroundColor: colors.accent, opacity: testingKey ? 0.65 : 1 },
          ]}
        >
          {testingKey ? (
            <ActivityIndicator size="small" color={colors.onAccent} />
          ) : (
            <Text style={[styles.captionStrong, { color: colors.onAccent }]}>
              Test &amp; Save Key
            </Text>
          )}
        </Pressable>

        {hasApiKey ? (
          <Pressable
            onPress={() => setRemoveKeyConfirmOpen(true)}
            style={[styles.smallBtn, { backgroundColor: colors.bg }]}
          >
            <Text style={[styles.captionStrong, { color: colors.bad }]}>Remove Saved Key</Text>
          </Pressable>
        ) : null}

        <Text style={[styles.captionStrong, { color: colors.mute, marginTop: spacing.xs }]}>
          Allowed Context Modules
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
              trackColor={{ false: colors.line, true: colors.accent }}
            />
          </View>
        ))}
      </FormSheet>

      <ConfirmSheet
        visible={removeKeyConfirmOpen}
        title="Remove API Key"
        message="Delete the saved key from SecureStore and switch back to offline rules?"
        confirmLabel="Remove"
        onCancel={() => setRemoveKeyConfirmOpen(false)}
        onConfirm={() => {
          setRemoveKeyConfirmOpen(false);
          void updateApiKey('').then(async () => {
            await updateLlmConfig({ ...llmConfig, enabled: false });
            setApiKeyDraft('');
            setLlmFormMsg({ tone: 'success', text: 'API key removed. Offline mode active.' });
          });
        }}
      />

      <ConfirmSheet
        visible={clearConfirmOpen}
        title={t('agent_clear_title')}
        message={t('agent_clear_body')}
        onCancel={() => setClearConfirmOpen(false)}
        onConfirm={() => {
          void clearHistory();
          setClearConfirmOpen(false);
        }}
      />

      <ConfirmSheet
        visible={destructivePending !== null}
        title={t('common_confirm')}
        message={destructivePending?.action.summary ?? ''}
        confirmLabel="Run Action"
        onCancel={() => setDestructivePending(null)}
        onConfirm={() => {
          const item = destructivePending;
          setDestructivePending(null);
          if (item) void performConfirmedAction(item.msgId, item.action);
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flexOne: { flex: 1 },
  topPad: {
    paddingTop: spacing.sm,
    paddingHorizontal: spacing.screenPadding,
  },
  chatScrollContent: {
    paddingHorizontal: spacing.screenPadding,
    paddingTop: spacing.xs,
    paddingBottom: spacing.md,
    flexGrow: 1,
  },
  composerWrap: {
    paddingHorizontal: spacing.screenPadding,
    paddingTop: spacing.xs,
  },
  iconPill: {
    minHeight: 36,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickBar: { maxHeight: 40, marginBottom: spacing.sm },
  quickContent: { gap: spacing.xs, alignItems: 'center' },
  quickChip: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
  },
  chatList: { gap: spacing.sm, marginBottom: spacing.md },
  body: { ...typography.body },
  bodyStrong: { ...typography.bodyStrong },
  caption: { ...typography.caption },
  captionStrong: { ...typography.caption, fontWeight: '600' },
  msgBubble: {
    borderRadius: radius.card,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.md,
    gap: spacing.sm,
    maxWidth: '90%',
  },
  userBubble: { alignSelf: 'flex-end' },
  botBubble: { alignSelf: 'flex-start' },
  confirmCard: {
    borderWidth: StyleSheet.hairlineWidth,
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
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.pill,
    padding: 6,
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
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  rowGap: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  modalInput: {
    minHeight: 44,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    ...typography.body,
  },
  providerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  providerChip: {
    minHeight: 36,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  smallBtn: {
    minHeight: 44,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
