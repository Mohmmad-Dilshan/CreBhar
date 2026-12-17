export const DEFAULT_NOTE_FOLDERS = [
  'General',
  'Snippets',
  'Prompts',
  'SOPs',
  'Meetings',
  'Private',
] as const;

export interface NoteItem {
  id: number;
  workspaceId: number;
  folder: string;
  title: string;
  body: string;
  tags: string[];
  pinned: boolean;
  isPrivate: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateNoteInput {
  workspaceId: number;
  folder?: string;
  title: string;
  body?: string;
  tags?: string[];
  pinned?: boolean;
  isPrivate?: boolean;
}

export interface UpdateNoteInput {
  folder?: string;
  title?: string;
  body?: string;
  tags?: string[];
  pinned?: boolean;
  isPrivate?: boolean;
}
