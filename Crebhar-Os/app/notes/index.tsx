import {
  ArrowLeft,
  FileText,
  Lock,
  Pin,
  Plus,
  Search,
  Share2,
  Trash2,
  Unlock,
} from 'lucide-react-native';
import { useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';

import { useRouter } from 'expo-router';

import { ScreenContainer } from '@/components/ScreenContainer';
import { VaultLockGate } from '@/components/VaultLockGate';
import { WorkspaceSwitcher } from '@/components/WorkspaceSwitcher';
import { useVaultScreenProtection } from '@/core/security';
import { radius, spacing, typography, useTheme } from '@/core/theme';
import { triggerLightHaptic } from '@/core/utils/haptics';
import { DEFAULT_NOTE_FOLDERS, filterNotes, parseTagsInput, useNotesStore } from '@/features/notes';
import { expandWorkspaceIds, useWorkspacesStore } from '@/features/workspaces';
import { useVaultStore } from '@/features/vault';

export default function NotesScreen() {
  useVaultScreenProtection();

  const { colors } = useTheme();
  const router = useRouter();
  const notesList = useNotesStore((s) => s.notes);
  const addNote = useNotesStore((s) => s.addNote);
  const togglePin = useNotesStore((s) => s.togglePin);
  const deleteNote = useNotesStore((s) => s.deleteNote);

  const workspaces = useWorkspacesStore((s) => s.workspaces);
  const selectedWorkspaceId = useWorkspacesStore((s) => s.selectedWorkspaceId);
  const vaultUnlocked = useVaultStore((s) => s.unlocked);
  const lockVault = useVaultStore((s) => s.lockVault);

  const [folder, setFolder] = useState<string>('All');
  const [query, setQuery] = useState('');
  const [privateRequested, setPrivateRequested] = useState(false);

  const privateUnlocked = privateRequested && vaultUnlocked;

  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [noteFolder, setNoteFolder] = useState('General');
  const [tagsRaw, setTagsRaw] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);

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

  const handleSaveNote = async () => {
    try {
      await addNote({
        workspaceId: activeWriteWsId,
        folder: isPrivate ? 'Private' : noteFolder,
        title,
        body,
        tags: parseTagsInput(tagsRaw),
        isPrivate,
      });
      setTitle('');
      setBody('');
      setTagsRaw('');
      setIsPrivate(false);
      setCreateOpen(false);
    } catch (err) {
      Alert.alert('Notes', err instanceof Error ? err.message : 'Save nahi ho paya');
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
              style={[styles.saveBtn, { backgroundColor: colors.accent }]}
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
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} accessibilityLabel="Back">
          <ArrowLeft size={20} color={colors.ink} />
        </Pressable>
        <View style={styles.flexOne}>
          <Text style={[styles.eyebrow, { color: colors.mute }]}>Knowledge Vault</Text>
          <Text style={[styles.title, { color: colors.ink }]}>Notes</Text>
        </View>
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
            <Unlock size={15} color={colors.ok} />
          ) : (
            <Lock size={15} color={colors.sun} />
          )}
          <Text style={[styles.captionStrong, { color: colors.ink }]}>
            {privateUnlocked ? 'Unlocked' : `Private (${privateCount})`}
          </Text>
        </Pressable>
        <Pressable
          onPress={() => {
            void triggerLightHaptic();
            setCreateOpen(true);
          }}
          style={[styles.addBtn, { backgroundColor: colors.accent }]}
        >
          <Plus size={18} color={colors.onAccent} />
        </Pressable>
      </View>

      <WorkspaceSwitcher />

      {/* Search Bar */}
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

      {/* Folders */}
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
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
          <FileText size={26} color={colors.accent} />
          <Text style={[styles.cardTitle, { color: colors.ink }]}>Koi Note nahi mila</Text>
          <Text style={[styles.body, { color: colors.mute }]}>
            Code snippets, SOPs, AI prompts ya personal notes save karo. Bank PIN/OTP kabhi mat
            likhna!
          </Text>
        </View>
      ) : (
        <View style={styles.stack}>
          {visibleNotes.map((note) => (
            <View
              key={note.id}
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
                  <Pressable
                    onPress={() => {
                      if (note.isPrivate) {
                        Alert.alert(
                          'Private Note',
                          'Private notes ko quick share se block kiya gaya hai.'
                        );
                        return;
                      }
                      void Share.share({ message: `${note.title}\n\n${note.body}` });
                    }}
                    hitSlop={8}
                  >
                    <Share2 size={16} color={colors.mute} />
                  </Pressable>
                  <Pressable onPress={() => void deleteNote(note.id)} hitSlop={8}>
                    <Trash2 size={16} color={colors.bad} />
                  </Pressable>
                </View>
              </View>
              {note.body ? (
                <Text style={[styles.body, { color: colors.ink }]} numberOfLines={5}>
                  {note.body}
                </Text>
              ) : null}
            </View>
          ))}
        </View>
      )}

      {/* Create Note Modal */}
      <Modal visible={createOpen} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View
            style={[styles.modalCard, { backgroundColor: colors.card, borderColor: colors.line }]}
          >
            <Text style={[styles.cardTitle, { color: colors.ink }]}>Naya Note</Text>
            <ScrollView style={styles.modalScroll} contentContainerStyle={styles.stackSm}>
              <TextInput
                value={title}
                onChangeText={setTitle}
                placeholder="Note title"
                placeholderTextColor={colors.mute}
                style={[styles.input, { color: colors.ink, borderColor: colors.line }]}
              />
              <TextInput
                value={body}
                onChangeText={setBody}
                placeholder="Details, checklist, code snippet or prompt..."
                placeholderTextColor={colors.mute}
                multiline
                style={[styles.textArea, { color: colors.ink, borderColor: colors.line }]}
              />
              <TextInput
                value={tagsRaw}
                onChangeText={setTagsRaw}
                placeholder="Tags (comma separated, e.g. react, deploy)"
                placeholderTextColor={colors.mute}
                style={[styles.input, { color: colors.ink, borderColor: colors.line }]}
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
                <Text style={[styles.bodyStrong, { color: colors.ink }]}>
                  Lock behind biometric/PIN (Private)
                </Text>
                <Switch value={isPrivate} onValueChange={setIsPrivate} />
              </View>
            </ScrollView>
            <View style={styles.rowBetween}>
              <Pressable onPress={() => setCreateOpen(false)} style={styles.backBtn}>
                <Text style={[styles.bodyStrong, { color: colors.mute }]}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={() => void handleSaveNote()}
                style={[styles.saveBtn, { backgroundColor: colors.accent }]}
              >
                <Text style={[styles.bodyStrong, { color: colors.onAccent }]}>Save Note</Text>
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
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  backBtn: {
    minWidth: 40,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flexOne: { flex: 1 },
  eyebrow: { ...typography.caption },
  title: { ...typography.largeTitle },
  lockPill: {
    minHeight: 36,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  addBtn: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtn: {
    minHeight: 40,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    minHeight: 42,
    marginBottom: spacing.sm,
  },
  searchInput: { flex: 1, ...typography.body },
  folderBar: { maxHeight: 42, marginBottom: spacing.md },
  folderContent: { gap: spacing.xs, alignItems: 'center' },
  chipPill: {
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
  },
  stack: { gap: spacing.md, marginBottom: spacing.xl },
  stackSm: { gap: spacing.sm },
  card: {
    borderRadius: radius.card,
    borderWidth: 1,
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
    gap: spacing.md,
    maxHeight: '85%',
  },
  unlockedNotice: { padding: spacing.lg, gap: spacing.md, alignItems: 'center' },
  modalScroll: { maxHeight: 400 },
  input: {
    minHeight: 42,
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    ...typography.body,
  },
  textArea: {
    minHeight: 110,
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    textAlignVertical: 'top',
    ...typography.body,
  },
});
