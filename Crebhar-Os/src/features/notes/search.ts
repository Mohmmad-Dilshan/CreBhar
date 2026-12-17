import type { NoteItem } from './types';

export interface NoteFilterOptions {
  workspaceIds: readonly number[] | null;
  folder?: string | null; // null or 'All' => all folders
  query?: string;
  tag?: string | null;
  includePrivateUnlocked: boolean;
}

/**
 * Filters and sorts notes (pinned first, then newest updatedAt).
 * Private notes are strictly omitted when includePrivateUnlocked is false.
 */
export function filterNotes(allNotes: readonly NoteItem[], options: NoteFilterOptions): NoteItem[] {
  const allowedWs = options.workspaceIds ? new Set(options.workspaceIds) : null;
  const folderFilter =
    options.folder && options.folder !== 'All' ? options.folder.trim().toLowerCase() : null;
  const query = options.query?.trim().toLowerCase() ?? '';
  const tagFilter = options.tag?.trim().toLowerCase() ?? '';

  return allNotes
    .filter((note) => {
      if (allowedWs && !allowedWs.has(note.workspaceId)) return false;
      if (note.isPrivate && !options.includePrivateUnlocked) return false;
      if (folderFilter && note.folder.toLowerCase() !== folderFilter) return false;
      if (tagFilter && !note.tags.some((t) => t.toLowerCase() === tagFilter)) return false;
      if (query) {
        const hay =
          `${note.title}\n${note.body}\n${note.folder}\n${note.tags.join(' ')}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return b.updatedAt.localeCompare(a.updatedAt) || b.id - a.id;
    });
}

export function extractUniqueNoteTags(list: readonly NoteItem[]): string[] {
  const seen = new Set<string>();
  for (const n of list) {
    for (const tag of n.tags) {
      const clean = tag.trim();
      if (clean) seen.add(clean);
    }
  }
  return Array.from(seen).sort((a, b) => a.localeCompare(b));
}

export function parseTagsInput(raw: string): string[] {
  return Array.from(
    new Set(
      raw
        .split(',')
        .map((t) => t.trim())
        .filter((t) => t.length > 0)
    )
  ).slice(0, 12);
}
