import {
  FileText,
  Lock,
  Pencil,
  Pin,
  Plus,
  Search,
  Share2,
  Trash2,
  Unlock,
} from 'lucide-react-native';
import { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';

import { ScreenContainer } from '@/components/ScreenContainer';
import { AppHeader, ConfirmSheet, EmptyState, FormSheet, InlineBanner } from '@/components/ui';
import { VaultLockGate } from '@/components/VaultLockGate';
import { WorkspaceSwitcher } from '@/components/WorkspaceSwitcher';
import { useI18n } from '@/core/i18n';
import { useVaultScreenProtection } from '@/core/security';
import { radius, spacing, typography, useTheme } from '@/core/theme';
import { triggerLightHaptic } from '@/core/utils/haptics';
import {
  DEFAULT_NOTE_FOLDERS,
  filterNotes,
  parseTagsInput,
  useNotesStore,
  type NoteItem,
} from '@/features/notes';
import { useVaultStore } from '@/features/vault';
import { expandWorkspaceIds, useWorkspacesStore } from '@/features/workspaces';

export default function NotesScreen() {
  useVaultScreenProtection();

  const { colors } = useTheme();
  const { t } = useI18n();
  const notesList = useNotesStore((s) => s.notes);
  const addNote = useNotesStore((s) => s.addNote);
  const updateNote = useNotesStore((s) => s.updateNote);
  const togglePin = useNotesStore((s) => s.togglePin);
  const deleteNote = useNotesStore((s) => s.deleteNote);

  const workspaces = useWorkspacesStore((s) => s.workspaces);
  const selectedWorkspaceId = useWorkspacesStore((s) => s.selectedWorkspaceId);
  const vaultUnlocked = useVaultStore((s) => s.unlocked);
  const lockVault = useVaultStore((s) => s.lockVault);

  const [folder, setFolder] = useState<string>('All');
  const [query, setQuery] = useState('');
  const [privateRequested, setPrivateRequested] = useState(false);
  const [banner, setBanner] = useState<{ tone: 'error' | 'info' | 'success'; text: string } | null>(
    null
  );

  const privateUnlocked = privateRequested && vaultUnlocked;

  const [formOpen, setFormOpen] = useState(false);
  const [editingNoteId, setEditingNoteId] = useState<number | null>(null);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [noteFolder, setNoteFolder] = useState('General');
  const [tagsRaw, setTagsRaw] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<number | null>(null);

  const expandedIds = useMemo(
    () => expandWorkspaceIds(selectedWorkspaceId, workspaces),
    [selectedWorkspaceId, workspaces]
  );

  const activeWriteWsId = useMemo(() => {
    if (selectedWorkspaceId !== null) return selectedWorkspaceId;
    return workspaces.find((w) => !w.archived)?.id ?? 1;
  }, [selectedWorkspaceId, workspaces]);

  const visibleNotes = useMemo(
    () =>
      filterNotes(notesList, {
        workspaceIds: expandedIds,
        folder,
        query,
        includePrivateUnlocked: privateUnlocked,
      }),
    [expandedIds, folder, notesList, privateUnlocked, query]
  );

  const privateCount = useMemo(() => notesList.filter((n) => n.isPrivate).length, [notesList]);

  const openCreateForm = () => {
    setEditingNoteId(null);
    setTitle('');
    setBody('');
    setNoteFolder('General');
    setTagsRaw('');
    setIsPrivate(false);
    setFormError(null);
    setFormOpen(true);
  };

  const openEditForm = (note: NoteItem) => {
    setEditingNoteId(note.id);
    setTitle(note.title);
    setBody(note.body);
    setNoteFolder(note.folder);
    setTagsRaw(note.tags.join(', '));
    setIsPrivate(note.isPrivate);
    setFormError(null);
    setFormOpen(true);
  };

  const handleSaveNote = async () => {
    try {
      setFormError(null);
      if (editingNoteId !== null) {
        await updateNote(editingNoteId, {
          title,
          body,
          folder: isPrivate ? 'Private' : noteFolder,
          tags: parseTagsInput(tagsRaw),
          isPrivate,
        });
        setBanner({ tone: 'success', text: 'Note updated.' });
      } else {
        await addNote({
          workspaceId: activeWriteWsId,
          folder: isPrivate ? 'Private' : noteFolder,
          title,
          body,
          tags: parseTagsInput(tagsRaw),
          isPrivate,
        });
        setBanner({ tone: 'success', text: 'Note saved.' });
      }
      setFormOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not save note.');
    }
  };

  if (privateRequested && !vaultUnlocked) {
    return (
      <ScreenContainer>
        <VaultLockGate>
          <View style={styles.unlockedNotice}>
            <Text style={[styles.cardTitle, { color: colors.ink }]}>Private Notes Unlocked</Text>
            <Pressable
              onPress={() => setPrivateRequested(true)}
              style={[styles.primaryPill, { backgroundColor: colors.accent }]}
            >
              <Text style={[styles.bodyStrong, { color: colors.onAccent }]}>Continue</Text>
            </Pressable>
          </View>
        </VaultLockGate>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <AppHeader
        subtitle="Knowledge Vault"
        title={t('mod_notes_title')}
        backLabel={t('common_back')}
        rightSlot={
          <>
            <Pressable
              onPress={() => {
                if (privateUnlocked) {
                  setPrivateRequested(false);
                  lockVault();
                } else {
                  setPrivateRequested(true);
                }
              }}
              style={[styles.lockPill, { borderColor: colors.line, backgroundColor: colors.card }]}
            >
              {privateUnlocked ? (
                <Unlock size={14} color={colors.ok} />
              ) : (
                <Lock size={14} color={colors.sun} />
              )}
              <Text style={[styles.captionStrong, { color: colors.ink }]}>
                {privateUnlocked ? 'Unlocked' : `Private (${privateCount})`}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => {
                void triggerLightHaptic();
                openCreateForm();
              }}
              accessibilityLabel="Add note"
              style={[styles.addBtn, { backgroundColor: colors.accent }]}
            >
              <Plus size={18} color={colors.onAccent} />
            </Pressable>
          </>
        }
      />

      <InlineBanner
        tone={banner?.tone}
        message={banner?.text ?? null}
        onDismiss={() => setBanner(null)}
      />

      <WorkspaceSwitcher />

      <View style={[styles.searchBox, { backgroundColor: colors.card, borderColor: colors.line }]}>
        <Search size={16} color={colors.mute} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search notes, tags, snippets..."
          placeholderTextColor={colors.mute}
          style={[styles.searchInput, { color: colors.ink }]}
        />
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.folderBar}
        contentContainerStyle={styles.folderContent}
      >
        {['All', ...DEFAULT_NOTE_FOLDERS].map((f) => {
          const active = folder === f;
          return (
            <Pressable
              key={f}
              onPress={() => {
                if (f === 'Private' && !privateUnlocked) {
                  setPrivateRequested(true);
                }
                setFolder(f);
              }}
              style={[
                styles.chipPill,
                {
                  backgroundColor: active ? colors.accent : colors.card,
                  borderColor: colors.line,
                },
              ]}
            >
              <Text
                style={[styles.captionStrong, { color: active ? colors.onAccent : colors.ink }]}
              >
                {f}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {visibleNotes.length === 0 ? (
        <EmptyState
          icon={<FileText size={26} color={colors.accent} />}
          title="No notes found"
          description="Save code snippets, SOPs, prompts, or locked personal notes. Never store PINs or OTPs."
          ctaLabel="New Note"
          onCtaPress={openCreateForm}
        />
      ) : (
        <View style={styles.stack}>
          {visibleNotes.map((note) => (
            <Pressable
              key={note.id}
              onPress={() => openEditForm(note)}
              style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}
            >
              <View style={styles.rowBetween}>
                <View style={styles.flexOne}>
                  <Text style={[styles.bodyStrong, { color: colors.ink }]}>
                    {note.isPrivate ? '🔒 ' : ''}
                    {note.title}
                  </Text>
                  <Text style={[styles.caption, { color: colors.mute }]}>
                    {note.folder}
                    {note.tags.length > 0 ? ` · #${note.tags.join(' #')}` : ''}
                  </Text>
                </View>
                <View style={styles.rowGap}>
                  <Pressable onPress={() => void togglePin(note.id)} hitSlop={8}>
                    <Pin size={16} color={note.pinned ? colors.accent : colors.mute} />
                  </Pressable>
                  <Pressable onPress={() => openEditForm(note)} hitSlop={8}>
                    <Pencil size={15} color={colors.mute} />
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      if (note.isPrivate) {
                        setBanner({
                          tone: 'info',
                          text: 'Private notes cannot be shared externally.',
                        });
                        return;
                      }
                      void Share.share({ message: `${note.title}\n\n${note.body}` }).catch(() => {
                        setBanner({ tone: 'error', text: 'Could not open share sheet.' });
                      });
                    }}
                    hitSlop={8}
                  >
                    <Share2 size={15} color={colors.mute} />
                  </Pressable>
                  <Pressable onPress={() => setPendingDeleteId(note.id)} hitSlop={8}>
                    <Trash2 size={15} color={colors.bad} />
                  </Pressable>
                </View>
              </View>
              {note.body ? (
                <Text style={[styles.body, { color: colors.ink }]} numberOfLines={5}>
                  {note.body}
                </Text>
              ) : null}
            </Pressable>
          ))}
        </View>
      )}

      <FormSheet
        visible={formOpen}
        title={editingNoteId !== null ? 'Edit Note' : 'New Note'}
        onClose={() => setFormOpen(false)}
        errorText={formError}
        onPrimaryPress={() => void handleSaveNote()}
      >
        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder="Note title"
          placeholderTextColor={colors.mute}
          style={[
            styles.input,
            { color: colors.ink, borderColor: colors.line, backgroundColor: colors.bg },
          ]}
        />
        <TextInput
          value={body}
          onChangeText={setBody}
          placeholder="Details, checklist, code snippet or prompt..."
          placeholderTextColor={colors.mute}
          multiline
          style={[
            styles.textArea,
            { color: colors.ink, borderColor: colors.line, backgroundColor: colors.bg },
          ]}
        />
        <TextInput
          value={tagsRaw}
          onChangeText={setTagsRaw}
          placeholder="Tags (comma separated)"
          placeholderTextColor={colors.mute}
          style={[
            styles.input,
            { color: colors.ink, borderColor: colors.line, backgroundColor: colors.bg },
          ]}
        />
        <View style={styles.rowGapWrap}>
          {DEFAULT_NOTE_FOLDERS.map((f) => (
            <Pressable
              key={f}
              onPress={() => {
                setNoteFolder(f);
                if (f === 'Private') setIsPrivate(true);
              }}
              style={[
                styles.chipPill,
                {
                  backgroundColor: noteFolder === f ? colors.accent : colors.bg,
                  borderColor: colors.line,
                },
              ]}
            >
              <Text
                style={[
                  styles.captionStrong,
                  { color: noteFolder === f ? colors.onAccent : colors.ink },
                ]}
              >
                {f}
              </Text>
            </Pressable>
          ))}
        </View>
        <View style={styles.rowBetween}>
          <Text style={[styles.bodyStrong, { color: colors.ink }]}>Lock as Private note</Text>
          <Switch
            value={isPrivate}
            onValueChange={setIsPrivate}
            trackColor={{ false: colors.line, true: colors.accent }}
          />
        </View>
      </FormSheet>

      <ConfirmSheet
        visible={pendingDeleteId !== null}
        title={t('common_delete_title')}
        message={t('common_delete_body')}
        onCancel={() => setPendingDeleteId(null)}
        onConfirm={() => {
          if (pendingDeleteId !== null) void deleteNote(pendingDeleteId);
          setPendingDeleteId(null);
        }}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  flexOne: { flex: 1 },
  lockPill: {
    minHeight: 36,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  addBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryPill: {
    minHeight: 42,
    paddingHorizontal: spacing.xl,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    minHeight: 42,
    marginBottom: spacing.sm,
  },
  searchInput: { flex: 1, ...typography.body },
  folderBar: { maxHeight: 42, marginBottom: spacing.md },
  folderContent: { gap: spacing.xs, alignItems: 'center' },
  chipPill: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
  },
  stack: { gap: spacing.sm, marginBottom: spacing.xl },
  card: {
    borderRadius: radius.card,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  cardTitle: { ...typography.title2 },
  body: { ...typography.body },
  bodyStrong: { ...typography.bodyStrong },
  caption: { ...typography.caption },
  captionStrong: { ...typography.caption, fontWeight: '600' },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  rowGap: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  rowGapWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  unlockedNotice: { padding: spacing.lg, gap: spacing.md, alignItems: 'center' },
  input: {
    minHeight: 44,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    ...typography.body,
  },
  textArea: {
    minHeight: 120,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    textAlignVertical: 'top',
    ...typography.body,
  },
});
