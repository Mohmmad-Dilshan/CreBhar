import {
  Briefcase,
  Check,
  FileText,
  Pencil,
  Play,
  Plus,
  Square,
  Trash2,
} from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { ScreenContainer } from '@/components/ScreenContainer';
import { AppHeader, ConfirmSheet, EmptyState, FormSheet, InlineBanner } from '@/components/ui';
import { WorkspaceSwitcher } from '@/components/WorkspaceSwitcher';
import { useI18n } from '@/core/i18n';
import { radius, spacing, typography, useTheme } from '@/core/theme';
import { formatLocalDateKey } from '@/core/utils/date';
import { useTasksStore } from '@/features/tasks';
import { sumProjectMinutes, useWorkStore, type WorkProject } from '@/features/work';
import { expandWorkspaceIds, useWorkspacesStore } from '@/features/workspaces';

type WorkTab = 'projects' | 'kanban' | 'logs';

export default function WorkScreen() {
  const { colors } = useTheme();
  const { t } = useI18n();

  const projects = useWorkStore((s) => s.projects);
  const timeEntries = useWorkStore((s) => s.timeEntries);
  const workLogs = useWorkStore((s) => s.workLogs);
  const activeTimer = useWorkStore((s) => s.activeTimer);
  const addProject = useWorkStore((s) => s.addProject);
  const updateProject = useWorkStore((s) => s.updateProject);
  const deleteProject = useWorkStore((s) => s.deleteProject);
  const deleteWorkLog = useWorkStore((s) => s.deleteWorkLog);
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
  const [banner, setBanner] = useState<{ tone: 'error' | 'success'; text: string } | null>(null);

  const [editingProj, setEditingProj] = useState<WorkProject | null>(null);
  const [editProjName, setEditProjName] = useState('');
  const [editProjClient, setEditProjClient] = useState('');
  const [editError, setEditError] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<{
    kind: 'project' | 'log';
    id: number;
    label: string;
  } | null>(null);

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
    return tasks.filter((item) => item.workspaceId !== null && allowed.has(item.workspaceId));
  }, [expandedIds, tasks]);

  const scopedLogs = useMemo(() => {
    if (!expandedIds) return workLogs;
    const allowed = new Set(expandedIds);
    return workLogs.filter((l) => allowed.has(l.workspaceId));
  }, [expandedIds, workLogs]);

  const todoTasks = useMemo(
    () => scopedTasks.filter((item) => item.doneAt === null && item.priority < 2),
    [scopedTasks]
  );
  const doingTasks = useMemo(
    () => scopedTasks.filter((item) => item.doneAt === null && item.priority === 2),
    [scopedTasks]
  );
  const doneTasks = useMemo(
    () => scopedTasks.filter((item) => item.doneAt !== null).slice(0, 8),
    [scopedTasks]
  );

  const handleAddProject = async () => {
    try {
      await addProject({ workspaceId: activeWriteWsId, name: projName, clientName });
      setProjName('');
      setClientName('');
      setBanner({ tone: 'success', text: 'Project added.' });
    } catch (err) {
      setBanner({
        tone: 'error',
        text: err instanceof Error ? err.message : 'Could not add project.',
      });
    }
  };

  const handleSaveEditProject = async () => {
    if (!editingProj) return;
    try {
      setEditError(null);
      await updateProject(editingProj.id, { name: editProjName, clientName: editProjClient });
      setEditingProj(null);
      setBanner({ tone: 'success', text: 'Project updated.' });
    } catch (err) {
      setEditError(err instanceof Error ? err.message : 'Could not update project.');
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
      setBanner({ tone: 'success', text: 'Work log saved.' });
    } catch (err) {
      setBanner({
        tone: 'error',
        text: err instanceof Error ? err.message : 'Could not save work log.',
      });
    }
  };

  return (
    <ScreenContainer>
      <AppHeader
        subtitle="Office & Projects"
        title={t('mod_work_title')}
        backLabel={t('common_back')}
      />

      <InlineBanner
        tone={banner?.tone}
        message={banner?.text ?? null}
        onDismiss={() => setBanner(null)}
      />

      <WorkspaceSwitcher />

      <View style={styles.tabsRow}>
        {(
          [
            { key: 'projects', label: 'Projects & Timer' },
            { key: 'kanban', label: 'Kanban' },
            { key: 'logs', label: 'Daily Logs' },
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
              style={[
                styles.input,
                { color: colors.ink, borderColor: colors.line, backgroundColor: colors.bg },
              ]}
            />
            <View style={styles.inlineRow}>
              <TextInput
                value={clientName}
                onChangeText={setClientName}
                placeholder="Client / Team (optional)"
                placeholderTextColor={colors.mute}
                style={[
                  styles.input,
                  { color: colors.ink, borderColor: colors.line, backgroundColor: colors.bg },
                ]}
              />
              <Pressable
                onPress={() => void handleAddProject()}
                style={[styles.saveBtn, { backgroundColor: colors.accent }]}
              >
                <Plus size={18} color={colors.onAccent} />
              </Pressable>
            </View>
          </View>

          {scopedProjects.length === 0 ? (
            <EmptyState
              icon={<Briefcase size={26} color={colors.accent} />}
              title="No projects yet"
              description="Add a client or internal project above to track status and work timer hours."
            />
          ) : (
            scopedProjects.map((proj) => {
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
                    <Pressable
                      onPress={() => {
                        setEditingProj(proj);
                        setEditProjName(proj.name);
                        setEditProjClient(proj.clientName ?? '');
                        setEditError(null);
                      }}
                      hitSlop={8}
                    >
                      <Pencil size={15} color={colors.mute} />
                    </Pressable>
                    <Pressable
                      onPress={() =>
                        setDeleteTarget({ kind: 'project', id: proj.id, label: proj.name })
                      }
                      hitSlop={8}
                    >
                      <Trash2 size={15} color={colors.bad} />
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
                      {isTracking ? 'Stop Timer & Log Time' : 'Start Work Timer'}
                    </Text>
                  </Pressable>
                </View>
              );
            })
          )}
        </View>
      ) : null}

      {tab === 'kanban' ? (
        <View style={styles.stack}>
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
            <View style={styles.inlineRow}>
              <TextInput
                value={kanbanTitle}
                onChangeText={setKanbanTitle}
                placeholder="Add priority work task..."
                placeholderTextColor={colors.mute}
                returnKeyType="done"
                onSubmitEditing={() => {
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
                  }).then((created) => {
                    if (created) {
                      setKanbanTitle('');
                      setBanner({ tone: 'success', text: 'Work task added.' });
                    } else {
                      setBanner({
                        tone: 'error',
                        text: useTasksStore.getState().error ?? 'Could not add task.',
                      });
                    }
                  });
                }}
                style={[
                  styles.input,
                  { color: colors.ink, borderColor: colors.line, backgroundColor: colors.bg },
                ]}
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
                  }).then((created) => {
                    if (created) {
                      setKanbanTitle('');
                      setBanner({ tone: 'success', text: 'Work task added.' });
                    } else {
                      setBanner({
                        tone: 'error',
                        text: useTasksStore.getState().error ?? 'Could not add task.',
                      });
                    }
                  });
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
                <Text style={[styles.caption, { color: colors.mute }]}>Nothing in this lane</Text>
              ) : (
                col.items.map((item) => (
                  <Pressable
                    key={item.id}
                    onPress={() => void toggleTaskDone(item.id)}
                    style={[styles.kanbanItem, { borderColor: colors.line }]}
                  >
                    <Text style={[styles.body, { color: colors.ink, flex: 1 }]}>{item.title}</Text>
                    <Check size={16} color={item.doneAt ? colors.ok : colors.mute} />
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
              placeholder="Summary of today's deliverables..."
              placeholderTextColor={colors.mute}
              multiline
              style={[
                styles.input,
                { color: colors.ink, borderColor: colors.line, backgroundColor: colors.bg },
              ]}
            />
            <View style={styles.inlineRow}>
              <TextInput
                value={logInvoiceDue}
                onChangeText={setLogInvoiceDue}
                placeholder="Invoice due YYYY-MM-DD (optional)"
                placeholderTextColor={colors.mute}
                style={[
                  styles.input,
                  { color: colors.ink, borderColor: colors.line, backgroundColor: colors.bg },
                ]}
              />
              <Pressable
                onPress={() => void handleAddWorkLog()}
                style={[styles.saveBtn, { backgroundColor: colors.accent }]}
              >
                <Plus size={18} color={colors.onAccent} />
              </Pressable>
            </View>
          </View>

          {scopedLogs.length === 0 ? (
            <EmptyState
              icon={<FileText size={26} color={colors.accent} />}
              title="No daily logs yet"
              description="Log deliverables and track invoice due dates right here."
            />
          ) : (
            scopedLogs.map((l) => (
              <View
                key={l.id}
                style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}
              >
                <View style={styles.rowBetween}>
                  <Text style={[styles.caption, { color: colors.mute }]}>{l.date}</Text>
                  <Pressable
                    onPress={() =>
                      setDeleteTarget({ kind: 'log', id: l.id, label: l.summary.slice(0, 32) })
                    }
                    hitSlop={8}
                  >
                    <Trash2 size={15} color={colors.bad} />
                  </Pressable>
                </View>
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
                      {l.invoiceSettled ? 'Settled' : 'Pending (tap to settle)'}
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            ))
          )}
        </View>
      ) : null}

      <FormSheet
        visible={editingProj !== null}
        title="Edit Project"
        onClose={() => setEditingProj(null)}
        errorText={editError}
        onPrimaryPress={() => void handleSaveEditProject()}
      >
        <TextInput
          value={editProjName}
          onChangeText={setEditProjName}
          placeholder="Project name"
          placeholderTextColor={colors.mute}
          style={[
            styles.input,
            { color: colors.ink, borderColor: colors.line, backgroundColor: colors.bg },
          ]}
        />
        <TextInput
          value={editProjClient}
          onChangeText={setEditProjClient}
          placeholder="Client / Team"
          placeholderTextColor={colors.mute}
          style={[
            styles.input,
            { color: colors.ink, borderColor: colors.line, backgroundColor: colors.bg },
          ]}
        />
      </FormSheet>

      <ConfirmSheet
        visible={deleteTarget !== null}
        title={t('common_delete_title')}
        message={deleteTarget ? `Remove "${deleteTarget.label}"?` : t('common_delete_body')}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          const tgt = deleteTarget;
          setDeleteTarget(null);
          if (!tgt) return;
          if (tgt.kind === 'project') void deleteProject(tgt.id);
          if (tgt.kind === 'log') void deleteWorkLog(tgt.id);
        }}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  flexOne: { flex: 1 },
  tabsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginBottom: spacing.md },
  tabChip: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
  },
  stack: { gap: spacing.sm, marginBottom: spacing.xl },
  card: {
    borderRadius: radius.card,
    borderWidth: StyleSheet.hairlineWidth,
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
    minHeight: 42,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    ...typography.body,
  },
  saveBtn: {
    width: 42,
    height: 42,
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
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
  },
  timerBtn: {
    minHeight: 40,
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
    paddingVertical: spacing.xs + 2,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: spacing.sm,
  },
});
