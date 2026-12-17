export type TaskPriority = 0 | 1 | 2;

export type DayChipChoice = 'today' | 'tomorrow' | 'dayAfter' | 'none';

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
  module: string | null;
  doneAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTaskInput {
  title: string;
  notes?: string | null;
  dayChoice: DayChipChoice;
  timeHHMM: string;
  priority: TaskPriority;
  alarmOn: boolean;
}

export interface UpcomingGroup {
  dateKey: string;
  title: string;
  tasks: Task[];
}

export interface TaskPartitions {
  overdueTasks: Task[];
  todayTasks: Task[];
  todayPendingCount: number;
  todayDoneCount: number;
  todayProgress: number;
  upcomingGroups: UpcomingGroup[];
}
