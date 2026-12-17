import { useRouter } from 'expo-router';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Flag,
  Plus,
  Sparkles,
  Target,
  Trash2,
} from 'lucide-react-native';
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
import { TaskRow } from '@/components/TaskRow';
import { ThemeButton } from '@/components/ThemeButton';
import { WorkspaceSwitcher } from '@/components/WorkspaceSwitcher';
import { radius, spacing, typography, useTheme } from '@/core/theme';
import { formatCurrentMonthYYYYMM, shiftMonthYYYYMM } from '@/core/utils/currency';
import { extractDateKeyFromIso, formatLocalDateKey } from '@/core/utils/date';
import { triggerLightHaptic, triggerSelectionHaptic } from '@/core/utils/haptics';
import { computeGoalProgress, filterGoalsByWorkspaces, useGoalsStore } from '@/features/goals';
import {
  buildMonthGrid,
  daysUntilOccurrence,
  doesImportantDayMatchDate,
  formatMonthHeading,
  usePlannerStore,
  type ImportantDayKind,
} from '@/features/planner';
import { partitionTasks, useTasksStore } from '@/features/tasks';
import { expandWorkspaceIds, useWorkspacesStore } from '@/features/workspaces';

type PlanMode = 'list' | 'month' | 'goals';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
const IMPORTANT_KINDS: { key: ImportantDayKind; label: string }[] = [
  { key: 'birthday', label: 'Birthday' },
  { key: 'anniversary', label: 'Anniversary' },
  { key: 'deadline', label: 'Deadline' },
  { key: 'renewal', label: 'Renewal' },
  { key: 'exam', label: 'Exam' },
  { key: 'custom', label: 'Custom' },
];
const REMIND_BEFORE_OPTIONS = [0, 1, 3, 7] as const;

export default function PlanScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const tasks = useTasksStore((s) => s.tasks);
  const addTask = useTasksStore((s) => s.addTask);
  const toggleTaskDone = useTasksStore((s) => s.toggleTaskDone);
  const toggleTaskAlarm = useTasksStore((s) => s.toggleTaskAlarm);
  const snoozeTask = useTasksStore((s) => s.snoozeTask);
  const deleteTask = useTasksStore((s) => s.deleteTask);
  const openAddSheet = useTasksStore((s) => s.openAddSheet);
  const openEditSheet = useTasksStore((s) => s.openEditSheet);

  const workspaces = useWorkspacesStore((s) => s.workspaces);
  const selectedWorkspaceId = useWorkspacesStore((s) => s.selectedWorkspaceId);

  const importantDays = usePlannerStore((s) => s.importantDays);
  const monthlyReviews = usePlannerStore((s) => s.monthlyReviews);
  const addImportantDay = usePlannerStore((s) => s.addImportantDay);
  const deleteImportantDay = usePlannerStore((s) => s.deleteImportantDay);
  const saveMonthlyReview = usePlannerStore((s) => s.saveMonthlyReview);

  const goals = useGoalsStore((s) => s.goals);
  const milestones = useGoalsStore((s) => s.milestones);
  const setGoalValue = useGoalsStore((s) => s.setGoalValue);

  const todayKey = formatLocalDateKey(new Date());
  const [mode, setMode] = useState<PlanMode>('list');
  const [activeMonth, setActiveMonth] = useState<string>(() => formatCurrentMonthYYYYMM());
  const [selectedDateKey, setSelectedDateKey] = useState<string>(todayKey);
  const [quickDayTaskTitle, setQuickDayTaskTitle] = useState('');

  // Important Day Modal state
  const [impModalOpen, setImpModalOpen] = useState(false);
  const [impTitle, setImpTitle] = useState('');
  const [impDate, setImpDate] = useState(todayKey);
  const [impKind, setImpKind] = useState<ImportantDayKind>('birthday');
  const [impRepeatYearly, setImpRepeatYearly] = useState(true);
  const [impRemindBefore, setImpRemindBefore] = useState<number>(1);
  const [impNote, setImpNote] = useState('');

  // Monthly Review Modal state
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [focus1, setFocus1] = useState('');
  const [focus2, setFocus2] = useState('');
  const [focus3, setFocus3] = useState('');
  const [winsInput, setWinsInput] = useState('');
  const [missesInput, setMissesInput] = useState('');
  const [nextFocusInput, setNextFocusInput] = useState('');

  const expandedWorkspaceIds = useMemo(
    () => expandWorkspaceIds(selectedWorkspaceId, workspaces),
    [selectedWorkspaceId, workspaces]
  );

  const activeWriteWorkspaceId = useMemo(() => {
    if (selectedWorkspaceId !== null) return selectedWorkspaceId;
    return workspaces.find((w) => !w.archived)?.id ?? 1;
  }, [selectedWorkspaceId, workspaces]);

  const workspaceScopedTasks = useMemo(() => {
    if (!expandedWorkspaceIds) return tasks;
    const allowed = new Set(expandedWorkspaceIds);
    return tasks.filter((t) => t.workspaceId !== null && allowed.has(t.workspaceId));
  }, [expandedWorkspaceIds, tasks]);

  const { upcomingGroups } = useMemo(
    () => partitionTasks(tasks, new Date(), expandedWorkspaceIds),
    [expandedWorkspaceIds, tasks]
  );

  const totalUpcoming = useMemo(
    () =>
      upcomingGroups.reduce((acc, g) => acc + g.tasks.filter((t) => t.doneAt === null).length, 0),
    [upcomingGroups]
  );

  const scopedImportantDays = useMemo(() => {
    if (!expandedWorkspaceIds) return importantDays;
    const allowed = new Set(expandedWorkspaceIds);
    return importantDays.filter((d) => d.workspaceId === null || allowed.has(d.workspaceId));
  }, [expandedWorkspaceIds, importantDays]);

  const upcomingImportantDays = useMemo(() => {
    return scopedImportantDays
      .map((item) => ({ item, daysAway: daysUntilOccurrence(item) }))
      .filter(
        (x): x is { item: typeof x.item; daysAway: number } =>
          x.daysAway !== null && x.daysAway <= 30
      )
      .sort((a, b) => a.daysAway - b.daysAway);
  }, [scopedImportantDays]);

  const monthCells = useMemo(() => buildMonthGrid(activeMonth), [activeMonth]);

  const tasksByDateKey = useMemo(() => {
    const map = new Map<string, number>();
    for (const t of workspaceScopedTasks) {
      if (t.doneAt !== null) continue;
      const key = extractDateKeyFromIso(t.dueAt);
      if (key) {
        map.set(key, (map.get(key) ?? 0) + 1);
      }
    }
    return map;
  }, [workspaceScopedTasks]);

  const selectedDayTasks = useMemo(
    () => workspaceScopedTasks.filter((t) => extractDateKeyFromIso(t.dueAt) === selectedDateKey),
    [selectedDateKey, workspaceScopedTasks]
  );

  const selectedDayImportant = useMemo(
    () => scopedImportantDays.filter((d) => doesImportantDayMatchDate(d, selectedDateKey)),
    [scopedImportantDays, selectedDateKey]
  );

  const activeMonthReview = useMemo(() => {
    return (
      monthlyReviews.find(
        (r) => r.month === activeMonth && (r.workspaceId ?? null) === (selectedWorkspaceId ?? null)
      ) ?? null
    );
  }, [activeMonth, monthlyReviews, selectedWorkspaceId]);

  const scopedGoals = useMemo(
    () => filterGoalsByWorkspaces(goals, expandedWorkspaceIds),
    [expandedWorkspaceIds, goals]
  );

  const handleOpenImportantModal = () => {
    setImpTitle('');
    setImpDate(selectedDateKey);
    setImpKind('birthday');
    setImpRepeatYearly(true);
    setImpRemindBefore(1);
    setImpNote('');
    setImpModalOpen(true);
  };

  const handleSaveImportantDay = async () => {
    try {
      await addImportantDay({
        title: impTitle,
        date: impDate,
        kind: impKind,
        repeatYearly: impRepeatYearly,
        remindDaysBefore: impRemindBefore,
        workspaceId: selectedWorkspaceId,
        note: impNote,
      });
      setImpModalOpen(false);
    } catch (err) {
      Alert.alert('Important Day', err instanceof Error ? err.message : 'Save nahi ho paya');
    }
  };

  const handleOpenReviewModal = () => {
    setFocus1(activeMonthReview?.topFocus[0] ?? '');
    setFocus2(activeMonthReview?.topFocus[1] ?? '');
    setFocus3(activeMonthReview?.topFocus[2] ?? '');
    setWinsInput(activeMonthReview?.wins ?? '');
    setMissesInput(activeMonthReview?.misses ?? '');
    setNextFocusInput(activeMonthReview?.nextFocus ?? '');
    setReviewModalOpen(true);
  };

  const handleSaveMonthlyReview = async () => {
    try {
      await saveMonthlyReview({
        workspaceId: selectedWorkspaceId,
        month: activeMonth,
        topFocus: [focus1, focus2, focus3],
        wins: winsInput,
        misses: missesInput,
        nextFocus: nextFocusInput,
      });
      setReviewModalOpen(false);
    } catch (err) {
      Alert.alert('Month Review', err instanceof Error ? err.message : 'Save nahi ho paya');
    }
  };

  const handleQuickAddTaskForDay = async () => {
    const clean = quickDayTaskTitle.trim();
    if (!clean) return;
    await addTask({
      title: clean,
      dayChoice: 'custom',
      customDateKey: selectedDateKey,
      timeHHMM: '09:00',
      priority: 1,
      alarmOn: false,
      workspaceId: activeWriteWorkspaceId,
      module: 'planner',
    });
    setQuickDayTaskTitle('');
  };

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={[styles.eyebrow, { color: colors.mute }]}>Aage ka plan</Text>
          <Text style={[styles.title, { color: colors.ink }]}>Plan</Text>
          <Text style={[styles.subtitle, { color: colors.mute }]}>
            {totalUpcoming} aane wale kaam ·{' '}
            {scopedGoals.filter((g) => g.status === 'active').length} goals
          </Text>
        </View>
        <ThemeButton />
      </View>

      {/* Top Segmented Mode Switcher: List | Month | Goals */}
      <View style={[styles.segmentBar, { backgroundColor: colors.card, borderColor: colors.line }]}>
        {(
          [
            { key: 'list', label: 'List' },
            { key: 'month', label: 'Month' },
            { key: 'goals', label: 'Goals' },
          ] as const
        ).map((tab) => {
          const active = mode === tab.key;
          return (
            <Pressable
              key={tab.key}
              onPress={() => {
                void triggerSelectionHaptic();
                setMode(tab.key);
              }}
              style={[
                styles.segmentBtn,
                { backgroundColor: active ? colors.accent : 'transparent' },
              ]}
            >
              <Text style={[styles.segmentLabel, { color: active ? colors.onAccent : colors.ink }]}>
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <WorkspaceSwitcher />

      {mode === 'list' ? (
        <>
          {upcomingImportantDays.length > 0 ? (
            <View
              style={[styles.impCard, { backgroundColor: colors.card, borderColor: colors.line }]}
            >
              <View style={styles.rowBetween}>
                <View style={styles.rowGap}>
                  <Flag size={16} color={colors.sun} />
                  <Text style={[styles.sectionSmall, { color: colors.ink }]}>
                    Important Days (30 din me)
                  </Text>
                </View>
                <Pressable onPress={handleOpenImportantModal}>
                  <Text style={[styles.linkText, { color: colors.accent }]}>+ Add</Text>
                </Pressable>
              </View>
              {upcomingImportantDays.slice(0, 4).map(({ item, daysAway }) => (
                <View key={item.id} style={[styles.impRow, { borderColor: colors.line }]}>
                  <View style={styles.flexOne}>
                    <Text style={[styles.bodyStrong, { color: colors.ink }]}>{item.title}</Text>
                    <Text style={[styles.caption, { color: colors.mute }]}>
                      {item.date} · {item.kind} {item.repeatYearly ? '· yearly' : ''}
                    </Text>
                  </View>
                  <Text
                    style={[styles.daysChip, { color: daysAway === 0 ? colors.bad : colors.sun }]}
                  >
                    {daysAway === 0 ? 'Aaj!' : `${daysAway}d`}
                  </Text>
                </View>
              ))}
            </View>
          ) : null}

          {upcomingGroups.length === 0 ? (
            <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
              <View style={[styles.iconBox, { backgroundColor: colors.accentTint }]}>
                <CalendarDays size={24} color={colors.accent} />
              </View>
              <Text style={[styles.cardTitle, { color: colors.ink }]}>Aage kuch nahi</Text>
              <Text style={[styles.cardBody, { color: colors.mute }]}>
                Kal ke liye task add karo, ya Month tab me jaake pura calendar aur Important Days
                dekho.
              </Text>

              <View style={styles.rowGapWrap}>
                <Pressable
                  onPress={() => {
                    void triggerLightHaptic();
                    openAddSheet('tomorrow');
                  }}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.ctaButton,
                    { backgroundColor: colors.accent, opacity: pressed ? 0.85 : 1 },
                  ]}
                >
                  <Plus size={18} color={colors.onAccent} strokeWidth={2.4} />
                  <Text style={[styles.ctaText, { color: colors.onAccent }]}>
                    Kal ke liye add karo
                  </Text>
                </Pressable>

                <Pressable
                  onPress={handleOpenImportantModal}
                  style={[styles.secondaryBtn, { borderColor: colors.line }]}
                >
                  <Flag size={15} color={colors.sun} />
                  <Text style={[styles.bodyStrong, { color: colors.ink }]}>Important Day</Text>
                </Pressable>
              </View>
            </View>
          ) : (
            upcomingGroups.map((group) => (
              <View key={group.dateKey} style={styles.group}>
                <Text style={[styles.groupTitle, { color: colors.mute }]}>{group.title}</Text>
                {group.tasks.map((task) => (
                  <TaskRow
                    key={task.id}
                    task={task}
                    onToggleDone={(id) => void toggleTaskDone(id)}
                    onDelete={(id) => void deleteTask(id)}
                    onToggleAlarm={(id) => void toggleTaskAlarm(id)}
                    onSnooze={(id) => void snoozeTask(id)}
                    onPress={openEditSheet}
                  />
                ))}
              </View>
            ))
          )}
        </>
      ) : null}

      {mode === 'month' ? (
        <View style={styles.sectionStack}>
          {/* Month Navigator */}
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
            <View style={styles.rowBetween}>
              <Pressable
                onPress={() => setActiveMonth((m) => shiftMonthYYYYMM(m, -1))}
                style={[styles.navIconBtn, { borderColor: colors.line }]}
                accessibilityLabel="Previous month"
              >
                <ChevronLeft size={18} color={colors.ink} />
              </Pressable>
              <Text style={[styles.cardTitle, { color: colors.ink }]}>
                {formatMonthHeading(activeMonth)}
              </Text>
              <Pressable
                onPress={() => setActiveMonth((m) => shiftMonthYYYYMM(m, 1))}
                style={[styles.navIconBtn, { borderColor: colors.line }]}
                accessibilityLabel="Next month"
              >
                <ChevronRight size={18} color={colors.ink} />
              </Pressable>
            </View>

            {/* Weekday Header */}
            <View style={styles.weekRow}>
              {WEEKDAYS.map((w) => (
                <Text key={w} style={[styles.weekCellLabel, { color: colors.mute }]}>
                  {w}
                </Text>
              ))}
            </View>

            {/* 42-Cell Grid */}
            <View style={styles.gridWrap}>
              {monthCells.map((cell) => {
                const pendingCount = tasksByDateKey.get(cell.dateKey) ?? 0;
                const hasImp = scopedImportantDays.some((d) =>
                  doesImportantDayMatchDate(d, cell.dateKey)
                );
                const isSelected = cell.dateKey === selectedDateKey;
                const isToday = cell.dateKey === todayKey;

                return (
                  <Pressable
                    key={cell.dateKey}
                    onPress={() => {
                      void triggerSelectionHaptic();
                      setSelectedDateKey(cell.dateKey);
                    }}
                    style={[
                      styles.dayCell,
                      {
                        backgroundColor: isSelected
                          ? colors.accent
                          : isToday
                            ? colors.accentTint
                            : 'transparent',
                        borderColor: isToday ? colors.accent : 'transparent',
                        opacity: cell.inCurrentMonth ? 1 : 0.35,
                      },
                    ]}
                  >
                    <Text
                      style={[styles.dayNum, { color: isSelected ? colors.onAccent : colors.ink }]}
                    >
                      {cell.dayNumber}
                    </Text>
                    <View style={styles.dotRow}>
                      {pendingCount > 0 ? (
                        <View
                          style={[
                            styles.dot,
                            { backgroundColor: isSelected ? colors.onAccent : colors.accent },
                          ]}
                        />
                      ) : null}
                      {hasImp ? (
                        <View
                          style={[
                            styles.dot,
                            { backgroundColor: isSelected ? colors.onAccent : colors.sun },
                          ]}
                        />
                      ) : null}
                    </View>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.rowGapWrap}>
              <Pressable
                onPress={handleOpenImportantModal}
                style={[styles.secondaryBtn, { borderColor: colors.line }]}
              >
                <Flag size={14} color={colors.sun} />
                <Text style={[styles.captionStrong, { color: colors.ink }]}>+ Important Day</Text>
              </Pressable>
              <Pressable
                onPress={handleOpenReviewModal}
                style={[styles.secondaryBtn, { borderColor: colors.line }]}
              >
                <Sparkles size={14} color={colors.accent} />
                <Text style={[styles.captionStrong, { color: colors.ink }]}>
                  Month Focus & Review
                </Text>
              </Pressable>
            </View>
          </View>

          {/* Selected Date Agenda */}
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
            <Text style={[styles.sectionSmall, { color: colors.ink }]}>
              {selectedDateKey === todayKey ? `Aaj (${selectedDateKey})` : selectedDateKey}
            </Text>

            {selectedDayImportant.map((imp) => (
              <View key={imp.id} style={[styles.impRow, { borderColor: colors.line }]}>
                <Flag size={15} color={colors.sun} />
                <View style={styles.flexOne}>
                  <Text style={[styles.bodyStrong, { color: colors.ink }]}>{imp.title}</Text>
                  <Text style={[styles.caption, { color: colors.mute }]}>
                    {imp.kind} · Remind {imp.remindDaysBefore}d before
                  </Text>
                </View>
                <Pressable
                  onPress={() => void deleteImportantDay(imp.id)}
                  hitSlop={8}
                  accessibilityLabel="Delete important day"
                >
                  <Trash2 size={16} color={colors.bad} />
                </Pressable>
              </View>
            ))}

            <View style={styles.quickAddRow}>
              <TextInput
                value={quickDayTaskTitle}
                onChangeText={setQuickDayTaskTitle}
                placeholder={`${selectedDateKey} ke liye quick task...`}
                placeholderTextColor={colors.mute}
                style={[styles.inputInline, { color: colors.ink, borderColor: colors.line }]}
              />
              <Pressable
                onPress={() => void handleQuickAddTaskForDay()}
                style={[styles.inlineAddBtn, { backgroundColor: colors.accent }]}
              >
                <Plus size={18} color={colors.onAccent} />
              </Pressable>
            </View>

            {selectedDayTasks.length === 0 ? (
              <Text style={[styles.caption, { color: colors.mute }]}>
                Is tarikh pe koi scheduled task nahi hai.
              </Text>
            ) : (
              selectedDayTasks.map((task) => (
                <TaskRow
                  key={task.id}
                  task={task}
                  onToggleDone={(id) => void toggleTaskDone(id)}
                  onDelete={(id) => void deleteTask(id)}
                  onToggleAlarm={(id) => void toggleTaskAlarm(id)}
                  onSnooze={(id) => void snoozeTask(id)}
                  onPress={openEditSheet}
                />
              ))
            )}
          </View>

          {/* Monthly Top 3 Focus Card */}
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
            <View style={styles.rowBetween}>
              <Text style={[styles.sectionSmall, { color: colors.ink }]}>
                {formatMonthHeading(activeMonth)} · Top 3 Focus
              </Text>
              <Pressable onPress={handleOpenReviewModal}>
                <Text style={[styles.linkText, { color: colors.accent }]}>Edit</Text>
              </Pressable>
            </View>
            {activeMonthReview && activeMonthReview.topFocus.length > 0 ? (
              activeMonthReview.topFocus.map((item, idx) => (
                <Text key={`${idx}-${item}`} style={[styles.cardBody, { color: colors.ink }]}>
                  {idx + 1}. {item}
                </Text>
              ))
            ) : (
              <Text style={[styles.caption, { color: colors.mute }]}>
                Is mahine ke Top 3 priorities aur wins likhne ke liye Edit dabao.
              </Text>
            )}
          </View>
        </View>
      ) : null}

      {mode === 'goals' ? (
        <View style={styles.sectionStack}>
          <Pressable
            onPress={() => router.push('/goals')}
            style={[styles.ctaButton, { backgroundColor: colors.accent }]}
          >
            <Target size={18} color={colors.onAccent} />
            <Text style={[styles.ctaText, { color: colors.onAccent }]}>
              Open Full Goals & Milestones ({scopedGoals.length})
            </Text>
          </Pressable>

          {scopedGoals.length === 0 ? (
            <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
              <Text style={[styles.cardTitle, { color: colors.ink }]}>Abhi koi Goal nahi</Text>
              <Text style={[styles.cardBody, { color: colors.mute }]}>
                Full Goals Board khol ke targets, milestones aur linked tasks set karo.
              </Text>
            </View>
          ) : (
            scopedGoals.map((goal) => {
              const gMilestones = milestones.filter((m) => m.goalId === goal.id);
              const linkedTasks = tasks.filter((t) => t.goalId === goal.id);
              const doneTasks = linkedTasks.filter((t) => t.doneAt !== null).length;
              const summary = computeGoalProgress(goal, gMilestones, linkedTasks.length, doneTasks);

              return (
                <View
                  key={goal.id}
                  style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}
                >
                  <View style={styles.rowBetween}>
                    <Text style={[styles.bodyStrong, { color: colors.ink }]}>{goal.title}</Text>
                    <Text style={[styles.captionStrong, { color: colors.accent }]}>
                      {summary.overallPercent}%
                    </Text>
                  </View>
                  <View style={[styles.barTrack, { backgroundColor: colors.line }]}>
                    <View
                      style={[
                        styles.barFill,
                        {
                          width: `${summary.overallPercent}%`,
                          backgroundColor: goal.status === 'done' ? colors.ok : colors.accent,
                        },
                      ]}
                    />
                  </View>
                  <View style={styles.rowBetween}>
                    <Text style={[styles.caption, { color: colors.mute }]}>
                      {goal.currentValue}/{goal.targetValue} {goal.unit} · {summary.doneMilestones}/
                      {summary.totalMilestones} milestones
                    </Text>
                    <View style={styles.rowGap}>
                      <Pressable
                        onPress={() =>
                          void setGoalValue(goal.id, Math.max(0, goal.currentValue - 1))
                        }
                        style={[styles.stepBtn, { borderColor: colors.line }]}
                      >
                        <Text style={[styles.bodyStrong, { color: colors.ink }]}>-</Text>
                      </Pressable>
                      <Pressable
                        onPress={() => void setGoalValue(goal.id, goal.currentValue + 1)}
                        style={[styles.stepBtn, { borderColor: colors.line }]}
                      >
                        <Text style={[styles.bodyStrong, { color: colors.ink }]}>+</Text>
                      </Pressable>
                    </View>
                  </View>
                </View>
              );
            })
          )}
        </View>
      ) : null}

      {/* Important Day Modal */}
      <Modal visible={impModalOpen} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View
            style={[styles.modalCard, { backgroundColor: colors.card, borderColor: colors.line }]}
          >
            <Text style={[styles.cardTitle, { color: colors.ink }]}>Naya Important Day</Text>
            <ScrollView style={styles.modalScroll} contentContainerStyle={styles.modalBody}>
              <TextInput
                value={impTitle}
                onChangeText={setImpTitle}
                placeholder="Title (e.g. Mummy Birthday, Insurance Renewal)"
                placeholderTextColor={colors.mute}
                style={[styles.modalInput, { color: colors.ink, borderColor: colors.line }]}
              />
              <TextInput
                value={impDate}
                onChangeText={setImpDate}
                placeholder="Date YYYY-MM-DD"
                placeholderTextColor={colors.mute}
                style={[styles.modalInput, { color: colors.ink, borderColor: colors.line }]}
              />
              <View style={styles.rowGapWrap}>
                {IMPORTANT_KINDS.map((k) => (
                  <Pressable
                    key={k.key}
                    onPress={() => setImpKind(k.key)}
                    style={[
                      styles.chipPill,
                      {
                        backgroundColor: impKind === k.key ? colors.accent : colors.bg,
                        borderColor: colors.line,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.captionStrong,
                        { color: impKind === k.key ? colors.onAccent : colors.ink },
                      ]}
                    >
                      {k.label}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <View style={styles.rowBetween}>
                <Text style={[styles.bodyStrong, { color: colors.ink }]}>Har saal repeat karo</Text>
                <Switch value={impRepeatYearly} onValueChange={setImpRepeatYearly} />
              </View>

              <Text style={[styles.caption, { color: colors.mute }]}>
                Kitne din pehle yaad dilaye:
              </Text>
              <View style={styles.rowGapWrap}>
                {REMIND_BEFORE_OPTIONS.map((d) => (
                  <Pressable
                    key={d}
                    onPress={() => setImpRemindBefore(d)}
                    style={[
                      styles.chipPill,
                      {
                        backgroundColor: impRemindBefore === d ? colors.accent : colors.bg,
                        borderColor: colors.line,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.captionStrong,
                        { color: impRemindBefore === d ? colors.onAccent : colors.ink },
                      ]}
                    >
                      {d === 0 ? 'Same day' : `${d}d before`}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <TextInput
                value={impNote}
                onChangeText={setImpNote}
                placeholder="Note (optional)"
                placeholderTextColor={colors.mute}
                style={[styles.modalInput, { color: colors.ink, borderColor: colors.line }]}
              />
            </ScrollView>
            <View style={styles.rowBetween}>
              <Pressable onPress={() => setImpModalOpen(false)} style={styles.secondaryBtn}>
                <Text style={[styles.bodyStrong, { color: colors.mute }]}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={() => void handleSaveImportantDay()}
                style={[styles.ctaButton, { backgroundColor: colors.accent }]}
              >
                <Text style={[styles.ctaText, { color: colors.onAccent }]}>Save Day</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Monthly Review Modal */}
      <Modal visible={reviewModalOpen} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View
            style={[styles.modalCard, { backgroundColor: colors.card, borderColor: colors.line }]}
          >
            <Text style={[styles.cardTitle, { color: colors.ink }]}>
              {formatMonthHeading(activeMonth)} Review
            </Text>
            <ScrollView style={styles.modalScroll} contentContainerStyle={styles.modalBody}>
              <Text style={[styles.caption, { color: colors.mute }]}>Top 3 Focus Goals:</Text>
              <TextInput
                value={focus1}
                onChangeText={setFocus1}
                placeholder="Priority #1"
                placeholderTextColor={colors.mute}
                style={[styles.modalInput, { color: colors.ink, borderColor: colors.line }]}
              />
              <TextInput
                value={focus2}
                onChangeText={setFocus2}
                placeholder="Priority #2"
                placeholderTextColor={colors.mute}
                style={[styles.modalInput, { color: colors.ink, borderColor: colors.line }]}
              />
              <TextInput
                value={focus3}
                onChangeText={setFocus3}
                placeholder="Priority #3"
                placeholderTextColor={colors.mute}
                style={[styles.modalInput, { color: colors.ink, borderColor: colors.line }]}
              />
              <TextInput
                value={winsInput}
                onChangeText={setWinsInput}
                placeholder="Is mahine kya acha hua (Wins)"
                placeholderTextColor={colors.mute}
                multiline
                style={[styles.modalInput, { color: colors.ink, borderColor: colors.line }]}
              />
              <TextInput
                value={missesInput}
                onChangeText={setMissesInput}
                placeholder="Kya improve kar sakte hain"
                placeholderTextColor={colors.mute}
                multiline
                style={[styles.modalInput, { color: colors.ink, borderColor: colors.line }]}
              />
              <TextInput
                value={nextFocusInput}
                onChangeText={setNextFocusInput}
                placeholder="Agle mahine ka main focus"
                placeholderTextColor={colors.mute}
                style={[styles.modalInput, { color: colors.ink, borderColor: colors.line }]}
              />
            </ScrollView>
            <View style={styles.rowBetween}>
              <Pressable onPress={() => setReviewModalOpen(false)} style={styles.secondaryBtn}>
                <Text style={[styles.bodyStrong, { color: colors.mute }]}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={() => void handleSaveMonthlyReview()}
                style={[styles.ctaButton, { backgroundColor: colors.accent }]}
              >
                <Text style={[styles.ctaText, { color: colors.onAccent }]}>Save Review</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: spacing.md,
  },
  headerLeft: { flex: 1 },
  eyebrow: { ...typography.caption },
  title: { ...typography.largeTitle, marginTop: 2 },
  subtitle: { ...typography.caption, marginTop: 2 },
  segmentBar: {
    flexDirection: 'row',
    borderRadius: radius.pill,
    borderWidth: 1,
    padding: 4,
    marginBottom: spacing.md,
  },
  segmentBtn: {
    flex: 1,
    minHeight: 38,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentLabel: { ...typography.bodyStrong },
  group: { marginBottom: spacing.lg },
  groupTitle: {
    ...typography.section,
    marginBottom: spacing.sm,
    marginLeft: spacing.xs,
  },
  sectionStack: { gap: spacing.md, marginBottom: spacing.xl },
  card: {
    borderRadius: radius.card,
    borderWidth: 1,
    padding: spacing.lg,
    gap: spacing.md,
  },
  impCard: {
    borderRadius: radius.card,
    borderWidth: 1,
    padding: spacing.md,
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  impRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.xs,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  flexOne: { flex: 1 },
  sectionSmall: { ...typography.bodyStrong },
  bodyStrong: { ...typography.bodyStrong },
  caption: { ...typography.caption },
  captionStrong: { ...typography.caption, fontWeight: '600' },
  linkText: { ...typography.caption, fontWeight: '700' },
  daysChip: { ...typography.bodyStrong },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: { ...typography.title2 },
  cardBody: { ...typography.body },
  ctaButton: {
    alignSelf: 'flex-start',
    minHeight: spacing.minTouchTarget,
    paddingHorizontal: spacing.xl,
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  ctaText: { ...typography.bodyStrong },
  secondaryBtn: {
    minHeight: 38,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  rowGap: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  rowGapWrap: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.sm },
  navIconBtn: {
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekRow: { flexDirection: 'row' },
  weekCellLabel: {
    flex: 1,
    textAlign: 'center',
    ...typography.caption,
  },
  gridWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.2857%',
    aspectRatio: 1,
    borderRadius: radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 2,
  },
  dayNum: { ...typography.caption, fontWeight: '600' },
  dotRow: { flexDirection: 'row', gap: 3, marginTop: 2, minHeight: 5 },
  dot: { width: 5, height: 5, borderRadius: 99 },
  quickAddRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  inputInline: {
    flex: 1,
    minHeight: 42,
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    ...typography.body,
  },
  inlineAddBtn: {
    width: 42,
    height: 42,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  barTrack: {
    height: 8,
    borderRadius: 99,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 99,
  },
  stepBtn: {
    width: 34,
    height: 34,
    borderRadius: radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  modalCard: {
    borderRadius: radius.card,
    borderWidth: 1,
    padding: spacing.lg,
    maxHeight: '85%',
    gap: spacing.md,
  },
  modalScroll: { maxHeight: 420 },
  modalBody: { gap: spacing.sm },
  modalInput: {
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    ...typography.body,
  },
  chipPill: {
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
});
