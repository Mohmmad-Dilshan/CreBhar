export type FocusMode = '25' | '50' | '5' | 'custom';

export interface FocusSession {
  id: number;
  workspaceId: number;
  taskId: number | null;
  subjectId: number | null;
  mode: FocusMode;
  plannedMinutes: number;
  actualMinutes: number;
  startedAt: string;
  endedAt: string;
  completed: boolean;
  note: string | null;
}

export interface PersistedFocusTimer {
  endsAtMs: number;
  mode: FocusMode;
  plannedMinutes: number;
  startedAtIso: string;
  workspaceId: number;
  taskId: number | null;
  subjectId: number | null;
  notifId: string | null;
}

export interface CreateFocusSessionInput {
  workspaceId: number;
  taskId?: number | null;
  subjectId?: number | null;
  mode: FocusMode;
  plannedMinutes: number;
  actualMinutes: number;
  startedAt: string;
  endedAt: string;
  completed: boolean;
  note?: string | null;
}
