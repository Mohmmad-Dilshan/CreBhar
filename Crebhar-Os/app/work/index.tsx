import { useRouter } from 'expo-router';
import { ArrowLeft, Check, Play, Plus, Square } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { ScreenContainer } from '@/components/ScreenContainer';
import { WorkspaceSwitcher } from '@/components/WorkspaceSwitcher';
import { radius, spacing, typography, useTheme } from '@/core/theme';
import { formatLocalDateKey } from '@/core/utils/date';
import { useTasksStore } from '@/features/tasks';
import { sumProjectMinutes, useWorkStore } from '@/features/work';
import { expandWorkspaceIds, useWorkspacesStore } from '@/features/workspaces';

type WorkTab = 'projects' | 'kanban' | 'logs';

export default function WorkScreen() {
  const { colors } = useTheme();
  const router = useRouter();

  const projects = useWorkStore((s) => s.projects);
  const timeEntries = useWorkStore((s) => s.timeEntries);
  const workLogs = useWorkStore((s) => s.workLogs);
  const activeTimer = useWorkStore((s) => s.activeTimer);
  const addProject = useWorkStore((s) => s.addProject);
  const cycleProjectStatus = useWorkStore((s) => s.cycleProjectStatus);
  const startWorkTimer = useWorkStore((s) => s.startWorkTimer);
  const stopWorkTimer = useWorkStore((s) => s.stopWorkTimer);
  const addWorkLog = useWorkStore((s) => s.addWorkLog);
  const toggleInvoiceSettled = useWorkStore((s) => s.toggleInvoiceSettled);

  const tasks = useTasksStore((s) => s.tasks);
  const addTask = useTasksStore((s) => s.addTask);
  const toggleTaskDone = useTasksStore((s) => s.toggleTaskDone);

  const workspaces = useWorkspacesStore((s) => s.workspaces);
  const selectedWorkspaceId = useWorkspacesStore((s) => s.selectedWorkspaceId);

  const [tab, setTab] = useState<WorkTab>('projects');
  const [projName, setProjName] = useState('');
  const [clientName, setClientName] = useState('');
  const [kanbanTitle, setKanbanTitle] = useState('');
  const [logSummary, setLogSummary] = useState('');
  const [logInvoiceDue, setLogInvoiceDue] = useState('');

  const todayKey = formatLocalDateKey(new Date());

  const expandedIds = useMemo(
    () => expandWorkspaceIds(selectedWorkspaceId, workspaces),
    [selectedWorkspaceId, workspaces]
  );

  const activeWriteWsId = useMemo(() => {
    if (selectedWorkspaceId !== null) return selectedWorkspaceId;
    return workspaces.find((w) => w.kind === 'office' && !w.archived)?.id ?? workspaces[0]?.id ?? 1;
  }, [selectedWorkspaceId, workspaces]);

  const scopedProjects = useMemo(() => {
    if (!expandedIds) return projects;
    const allowed = new Set(expandedIds);
    return projects.filter((p) => allowed.has(p.workspaceId));
  }, [expandedIds, projects]);

  const scopedTasks = useMemo(() => {
    if (!expandedIds) return tasks;
    const allowed = new Set(expandedIds);
    return tasks.filter((t) => t.workspaceId !== null && allowed.has(t.workspaceId));
  }, [expandedIds, tasks]);

  const scopedLogs = useMemo(() => {
    if (!expandedIds) return workLogs;
    const allowed = new Set(expandedIds);
    return workLogs.filter((l) => allowed.has(l.workspaceId));
  }, [expandedIds, workLogs]);

  const todoTasks = useMemo(
    () => scopedTasks.filter((t) => t.doneAt === null && t.priority < 2),
    [scopedTasks]
  );
  const doingTasks = useMemo(
    () => scopedTasks.filter((t) => t.doneAt === null && t.priority === 2),
    [scopedTasks]
  );
  const doneTasks = useMemo(
    () => scopedTasks.filter((t) => t.doneAt !== null).slice(0, 8),
    [scopedTasks]
  );

  const handleAddProject = async () => {
    try {
      await addProject({ workspaceId: activeWriteWsId, name: projName, clientName });
      setProjName('');
      setClientName('');
    } catch (err) {
      Alert.alert('Project', err instanceof Error ? err.message : 'Save nahi ho paya');
    }
  };

  const handleAddWorkLog = async () => {
    try {
      await addWorkLog({
        workspaceId: activeWriteWsId,
        date: todayKey,
        summary: logSummary,
        invoiceDueDate: logInvoiceDue.trim() || null,
      });
      setLogSummary('');
      setLogInvoiceDue('');
    } catch (err) {
      Alert.alert('Work Log', err instanceof Error ? err.message : 'Save nahi ho paya');
    }
  };

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} accessibilityLabel="Back">
          <ArrowLeft size={20} color={colors.ink} />
        </Pressable>
        <View style={styles.flexOne}>
          <Text style={[styles.eyebrow, { color: colors.mute }]}>Office &amp; Projects</Text>
          <Text style={[styles.title, { color: colors.ink }]}>Work</Text>
        </View>
      </View>

      <WorkspaceSwitcher />

      <View style={styles.tabsRow}>
        {(
          [
            { key: 'projects', label: 'Projects & Timer' },
            { key: 'kanban', label: 'Kanban' },
            { key: 'logs', label: 'Daily Logs & Bills' },
          ] as const
        ).map((item) => {
          const active = tab === item.key;
          return (
            <Pressable
              key={item.key}
              onPress={() => setTab(item.key)}
              style={[
                styles.tabChip,
                {
                  backgroundColor: active ? colors.accent : colors.card,
                  borderColor: colors.line,
                },
              ]}
            >
              <Text
                style={[styles.captionStrong, { color: active ? colors.onAccent : colors.ink }]}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {tab === 'projects' ? (
        <View style={styles.stack}>
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
            <TextInput
              value={projName}
              onChangeText={setProjName}
              placeholder="Project name"
              placeholderTextColor={colors.mute}
              style={[styles.input, { color: colors.ink, borderColor: colors.line }]}
            />
            <View style={styles.inlineRow}>
              <TextInput
                value={clientName}
                onChangeText={setClientName}
                placeholder="Client / Team (optional)"
                placeholderTextColor={colors.mute}
                style={[styles.input, { color: colors.ink, borderColor: colors.line }]}
              />
              <Pressable
                onPress={() => void handleAddProject()}
                style={[styles.saveBtn, { backgroundColor: colors.accent }]}
              >
                <Plus size={18} color={colors.onAccent} />
              </Pressable>
            </View>
          </View>

          {scopedProjects.map((proj) => {
            const totalMins = sumProjectMinutes(timeEntries, proj.id);
            const isTracking = activeTimer?.projectId === proj.id;
            return (
              <View
                key={proj.id}
                style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}
              >
                <View style={styles.rowBetween}>
                  <View style={styles.flexOne}>
                    <Text style={[styles.bodyStrong, { color: colors.ink }]}>{proj.name}</Text>
                    <Text style={[styles.caption, { color: colors.mute }]}>
                      {proj.clientName ?? 'Internal'} · {Math.floor(totalMins / 60)}h{' '}
                      {totalMins % 60}m
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => void cycleProjectStatus(proj.id)}
                    style={[styles.statusBadge, { borderColor: colors.line }]}
                  >
                    <Text style={[styles.captionStrong, { color: colors.accent }]}>
                      {proj.status.toUpperCase()}
                    </Text>
                  </Pressable>
                </View>
                <Pressable
                  onPress={() => {
                    if (isTracking) {
                      void stopWorkTimer();
                    } else {
                      void startWorkTimer(proj.id, proj.workspaceId);
                    }
                  }}
                  style={[
                    styles.timerBtn,
                    { backgroundColor: isTracking ? colors.bad : colors.accentTint },
                  ]}
                >
                  {isTracking ? (
                    <Square size={15} color={colors.onAccent} />
                  ) : (
                    <Play size={15} color={colors.accent} />
                  )}
                  <Text
                    style={[
                      styles.captionStrong,
                      { color: isTracking ? colors.onAccent : colors.accent },
                    ]}
                  >
                    {isTracking ? 'Stop Work Timer & Log' : 'Start Work Timer'}
                  </Text>
                </Pressable>
              </View>
            );
          })}
        </View>
      ) : null}

      {tab === 'kanban' ? (
        <View style={styles.stack}>
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
            <View style={styles.inlineRow}>
              <TextInput
                value={kanbanTitle}
                onChangeText={setKanbanTitle}
                placeholder="Add Doing (High priority) work task..."
                placeholderTextColor={colors.mute}
                style={[styles.input, { color: colors.ink, borderColor: colors.line }]}
              />
              <Pressable
                onPress={() => {
                  const clean = kanbanTitle.trim();
                  if (!clean) return;
                  void addTask({
                    title: clean,
                    dayChoice: 'today',
                    timeHHMM: '11:00',
                    priority: 2,
                    alarmOn: false,
                    workspaceId: activeWriteWsId,
                    module: 'work',
                  });
                  setKanbanTitle('');
                }}
                style={[styles.saveBtn, { backgroundColor: colors.accent }]}
              >
                <Plus size={18} color={colors.onAccent} />
              </Pressable>
            </View>
          </View>

          {(
            [
              { title: `Doing / Priority (${doingTasks.length})`, items: doingTasks },
              { title: `To Do (${todoTasks.length})`, items: todoTasks },
              { title: `Done (${doneTasks.length})`, items: doneTasks },
            ] as const
          ).map((col) => (
            <View
              key={col.title}
              style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}
            >
              <Text style={[styles.bodyStrong, { color: colors.ink }]}>{col.title}</Text>
              {col.items.length === 0 ? (
                <Text style={[styles.caption, { color: colors.mute }]}>Empty</Text>
              ) : (
                col.items.map((t) => (
                  <Pressable
                    key={t.id}
                    onPress={() => void toggleTaskDone(t.id)}
                    style={[styles.kanbanItem, { borderColor: colors.line }]}
                  >
                    <Text style={[styles.body, { color: colors.ink }]}>{t.title}</Text>
                    <Check size={16} color={t.doneAt ? colors.ok : colors.mute} />
                  </Pressable>
                ))
              )}
            </View>
          ))}
        </View>
      ) : null}

      {tab === 'logs' ? (
        <View style={styles.stack}>
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
            <TextInput
              value={logSummary}
              onChangeText={setLogSummary}
              placeholder="Aaj kya deliver kiya (2-line work log)"
              placeholderTextColor={colors.mute}
              multiline
              style={[styles.input, { color: colors.ink, borderColor: colors.line }]}
            />
            <View style={styles.inlineRow}>
              <TextInput
                value={logInvoiceDue}
                onChangeText={setLogInvoiceDue}
                placeholder="Invoice due YYYY-MM-DD (optional)"
                placeholderTextColor={colors.mute}
                style={[styles.input, { color: colors.ink, borderColor: colors.line }]}
              />
              <Pressable
                onPress={() => void handleAddWorkLog()}
                style={[styles.saveBtn, { backgroundColor: colors.accent }]}
              >
                <Plus size={18} color={colors.onAccent} />
              </Pressable>
            </View>
          </View>

          {scopedLogs.map((l) => (
            <View
              key={l.id}
              style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}
            >
              <Text style={[styles.caption, { color: colors.mute }]}>{l.date}</Text>
              <Text style={[styles.bodyStrong, { color: colors.ink }]}>{l.summary}</Text>
              {l.invoiceDueDate ? (
                <Pressable onPress={() => void toggleInvoiceSettled(l.id)}>
                  <Text
                    style={[
                      styles.captionStrong,
                      { color: l.invoiceSettled ? colors.ok : colors.sun },
                    ]}
                  >
                    Invoice due {l.invoiceDueDate} ·{' '}
                    {l.invoiceSettled ? 'Settled ✓' : 'Pending (tap to settle)'}
                  </Text>
                </Pressable>
              ) : null}
            </View>
          ))}
        </View>
      ) : null}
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
  backBtn: {
    minWidth: 40,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flexOne: { flex: 1 },
  eyebrow: { ...typography.caption },
  title: { ...typography.largeTitle },
  tabsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginBottom: spacing.md },
  tabChip: {
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
  },
  stack: { gap: spacing.md, marginBottom: spacing.xl },
  card: {
    borderRadius: radius.card,
    borderWidth: 1,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  body: { ...typography.body },
  bodyStrong: { ...typography.bodyStrong },
  caption: { ...typography.caption },
  captionStrong: { ...typography.caption, fontWeight: '600' },
  inlineRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  input: {
    flex: 1,
    minHeight: 40,
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    ...typography.body,
  },
  saveBtn: {
    width: 40,
    height: 40,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  statusBadge: {
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
  },
  timerBtn: {
    minHeight: 38,
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  kanbanItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.xs,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
