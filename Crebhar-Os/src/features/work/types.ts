export type ProjectStatus = 'active' | 'on_hold' | 'done';

export interface WorkProject {
  id: number;
  workspaceId: number;
  name: string;
  clientName: string | null;
  status: ProjectStatus;
  deadline: string | null;
  billingNote: string | null;
  createdAt: string;
}

export interface WorkTimeEntry {
  id: number;
  projectId: number;
  workspaceId: number;
  startedAt: string;
  endedAt: string;
  durationMinutes: number;
  note: string | null;
}

export interface WorkLogItem {
  id: number;
  workspaceId: number;
  projectId: number | null;
  date: string;
  summary: string;
  nextAction: string | null;
  invoiceDueDate: string | null;
  invoiceSettled: boolean;
  createdAt: string;
}

export interface ActiveWorkTimer {
  projectId: number;
  workspaceId: number;
  startedAtIso: string;
}
