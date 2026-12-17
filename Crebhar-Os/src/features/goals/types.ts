export type GoalStatus = 'active' | 'done' | 'paused';

export interface Goal {
  id: number;
  workspaceId: number;
  title: string;
  description: string | null;
  unit: string;
  targetValue: number;
  currentValue: number;
  deadline: string | null; // YYYY-MM-DD
  status: GoalStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Milestone {
  id: number;
  goalId: number;
  title: string;
  done: boolean;
  dueDate: string | null;
  sortOrder: number;
}

export interface CreateGoalInput {
  workspaceId: number;
  title: string;
  description?: string | null;
  unit?: string;
  targetValue?: number;
  currentValue?: number;
  deadline?: string | null;
}

export interface CreateMilestoneInput {
  goalId: number;
  title: string;
  dueDate?: string | null;
}

export interface GoalProgressSummary {
  numericPercent: number;
  milestonePercent: number | null;
  overallPercent: number;
  doneMilestones: number;
  totalMilestones: number;
  linkedTasksTotal: number;
  linkedTasksDone: number;
}
