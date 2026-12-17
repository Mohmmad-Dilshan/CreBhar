export type TaskPriority = 0 | 1 | 2;

export type DayChipChoice = 'today' | 'tomorrow' | 'dayAfter' | 'custom' | 'none';

export type TodayRoutineGroupKey = 'morning' | 'afternoon' | 'evening' | 'night' | 'anytime';

export interface RoutineBlockGroup {
  key: TodayRoutineGroupKey;
  title: string;
  tasks: Task[];
}

export interface Task {
  id: number;
  title: string;
  notes: string | null;
  dueAt: string | null;
  block: string | null;
  priority: TaskPriority;
  repeatRule: string | null;
  alarmOn: boolean;
  notifId: string | null;
  workspaceId: number | null;
  categoryId: number | null;
  projectId: number | null;
  tripId: number | null;
  subjectId: number | null;
  goalId: number | null;
  module: string | null;
  doneAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTaskInput {
  title: string;
  notes?: string | null;
  dayChoice: DayChipChoice;
  customDateKey?: string | null;
  explicitDueAt?: string | null;
  timeHHMM: string;
  priority: TaskPriority;
  repeatRule?: string | null;
  alarmOn: boolean;
  workspaceId?: number | null;
  categoryId?: number | null;
  projectId?: number | null;
  tripId?: number | null;
  subjectId?: number | null;
  goalId?: number | null;
  module?: string | null;
}

export interface UpcomingGroup {
  dateKey: string;
  title: string;
  tasks: Task[];
}

export interface TaskPartitions {
  overdueTasks: Task[];
  todayTasks: Task[];
  todayRoutineGroups: RoutineBlockGroup[];
  todayPendingCount: number;
  todayDoneCount: number;
  todayProgress: number;
  upcomingGroups: UpcomingGroup[];
}
