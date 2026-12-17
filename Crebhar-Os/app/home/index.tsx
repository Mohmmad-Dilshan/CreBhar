import { useRouter } from 'expo-router';
import { ArrowLeft, CheckCircle2, Circle, FileText, Home, Plus, Trash2 } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { ScreenContainer } from '@/components/ScreenContainer';
import { WorkspaceSwitcher } from '@/components/WorkspaceSwitcher';
import { radius, spacing, typography, useTheme } from '@/core/theme';
import { useHomeStore, type HomeItemKind } from '@/features/home';
import { useVaultStore } from '@/features/vault';
import { expandWorkspaceIds, useWorkspacesStore } from '@/features/workspaces';

const KIND_TABS: { key: HomeItemKind; label: string; placeholder: string }[] = [
  { key: 'grocery', label: 'Grocery', placeholder: 'Item (e.g. Atta 5kg, Doodh)' },
  { key: 'chore', label: 'Chores', placeholder: 'Chore (e.g. Laundry, Clean desk)' },
  { key: 'maintenance', label: 'Maintenance', placeholder: 'Service (e.g. AC Filter Clean)' },
  { key: 'warranty', label: 'Warranties', placeholder: 'Appliance (e.g. Laptop / Fridge)' },
];

export default function HomeScreen() {
  const { colors } = useTheme();
  const router = useRouter();

  const items = useHomeStore((s) => s.items);
  const addItem = useHomeStore((s) => s.addItem);
  const toggleDone = useHomeStore((s) => s.toggleDone);
  const linkDocument = useHomeStore((s) => s.linkDocument);
  const deleteItem = useHomeStore((s) => s.deleteItem);

  const documents = useVaultStore((s) => s.documents);
  const workspaces = useWorkspacesStore((s) => s.workspaces);
  const selectedWorkspaceId = useWorkspacesStore((s) => s.selectedWorkspaceId);

  const [kind, setKind] = useState<HomeItemKind>('grocery');
  const [title, setTitle] = useState('');
  const [metaInput, setMetaInput] = useState('');
  const [dueDateInput, setDueDateInput] = useState('');
  const [docPickerTargetId, setDocPickerTargetId] = useState<number | null>(null);

  const expandedIds = useMemo(
    () => expandWorkspaceIds(selectedWorkspaceId, workspaces),
    [selectedWorkspaceId, workspaces]
  );

  const activeWriteWsId = useMemo(() => {
    if (selectedWorkspaceId !== null) return selectedWorkspaceId;
    return workspaces.find((w) => !w.archived)?.id ?? 1;
  }, [selectedWorkspaceId, workspaces]);

  const scopedItems = useMemo(() => {
    const allowed = expandedIds ? new Set(expandedIds) : null;
    return items.filter((i) => i.kind === kind && (!allowed || allowed.has(i.workspaceId)));
  }, [expandedIds, items, kind]);

  const activeTabMeta = KIND_TABS.find((t) => t.key === kind) ?? KIND_TABS[0]!;

  const handleAdd = async () => {
    try {
      await addItem({
        workspaceId: activeWriteWsId,
        kind,
        title,
        quantityOrCadence: metaInput.trim() || null,
        dueDate: dueDateInput.trim() || null,
      });
      setTitle('');
      setMetaInput('');
      setDueDateInput('');
    } catch (err) {
      Alert.alert('Home', err instanceof Error ? err.message : 'Save nahi ho paya');
    }
  };

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} accessibilityLabel="Back">
          <ArrowLeft size={20} color={colors.ink} />
        </Pressable>
        <View style={styles.flexOne}>
          <Text style={[styles.eyebrow, { color: colors.mute }]}>Personal &amp; Home</Text>
          <Text style={[styles.title, { color: colors.ink }]}>Home OS</Text>
        </View>
      </View>

      <WorkspaceSwitcher />

      <View style={styles.tabsRow}>
        {KIND_TABS.map((tab) => {
          const active = tab.key === kind;
          return (
            <Pressable
              key={tab.key}
              onPress={() => setKind(tab.key)}
              style={[
                styles.tabChip,
                {
                  backgroundColor: active ? colors.accent : colors.card,
                  borderColor: colors.line,
                },
              ]}
            >
              <Text
                style={[styles.captionStrong, { color: active ? colors.onAccent : colors.ink }]}
              >
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder={activeTabMeta.placeholder}
          placeholderTextColor={colors.mute}
          style={[styles.input, { color: colors.ink, borderColor: colors.line }]}
        />
        <View style={styles.inlineRow}>
          <TextInput
            value={metaInput}
            onChangeText={setMetaInput}
            placeholder={kind === 'grocery' ? 'Qty (2kg)' : 'Cadence / Brand'}
            placeholderTextColor={colors.mute}
            style={[styles.input, { color: colors.ink, borderColor: colors.line }]}
          />
          {kind === 'maintenance' || kind === 'warranty' ? (
            <TextInput
              value={dueDateInput}
              onChangeText={setDueDateInput}
              placeholder="YYYY-MM-DD"
              placeholderTextColor={colors.mute}
              style={[styles.input, { color: colors.ink, borderColor: colors.line }]}
            />
          ) : null}
          <Pressable
            onPress={() => void handleAdd()}
            style={[styles.addBtn, { backgroundColor: colors.accent }]}
          >
            <Plus size={18} color={colors.onAccent} />
          </Pressable>
        </View>
      </View>

      {scopedItems.length === 0 ? (
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
          <Home size={26} color={colors.accent} />
          <Text style={[styles.cardTitle, { color: colors.ink }]}>
            {activeTabMeta.label} khali hai
          </Text>
          <Text style={[styles.body, { color: colors.mute }]}>
            Upar se add karo. Warranties aur maintenance ko direct Vault bill/receipt se link bhi
            kar sakte ho!
          </Text>
        </View>
      ) : (
        <View style={styles.stack}>
          {scopedItems.map((item) => {
            const linkedDoc = item.documentId
              ? documents.find((d) => d.id === item.documentId)
              : null;
            return (
              <View
                key={item.id}
                style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}
              >
                <View style={styles.rowBetween}>
                  <Pressable
                    onPress={() => void toggleDone(item.id)}
                    style={[styles.rowGap, styles.flexOne]}
                  >
                    {item.done ? (
                      <CheckCircle2 size={18} color={colors.ok} />
                    ) : (
                      <Circle size={18} color={colors.mute} />
                    )}
                    <View style={styles.flexOne}>
                      <Text
                        style={[
                          styles.bodyStrong,
                          {
                            color: item.done ? colors.mute : colors.ink,
                            textDecorationLine: item.done ? 'line-through' : 'none',
                          },
                        ]}
                      >
                        {item.title}
                      </Text>
                      <Text style={[styles.caption, { color: colors.mute }]}>
                        {[item.quantityOrCadence, item.dueDate ? `Due ${item.dueDate}` : null]
                          .filter(Boolean)
                          .join(' · ') || activeTabMeta.label}
                      </Text>
                      {linkedDoc ? (
                        <Text style={[styles.caption, { color: colors.ok }]}>
                          Vault Bill: {linkedDoc.title}
                        </Text>
                      ) : null}
                    </View>
                  </Pressable>
                  {kind === 'warranty' || kind === 'maintenance' ? (
                    <Pressable
                      onPress={() => setDocPickerTargetId(item.id)}
                      style={[styles.linkBtn, { borderColor: colors.line }]}
                    >
                      <FileText size={13} color={colors.accent} />
                      <Text style={[styles.captionStrong, { color: colors.accent }]}>
                        {linkedDoc ? 'Bill' : 'Link'}
                      </Text>
                    </Pressable>
                  ) : null}
                  <Pressable onPress={() => void deleteItem(item.id)} hitSlop={8}>
                    <Trash2 size={16} color={colors.bad} />
                  </Pressable>
                </View>
              </View>
            );
          })}
        </View>
      )}

      {/* Vault Doc Picker Modal for Warranties */}
      <Modal visible={docPickerTargetId !== null} transparent animationType="slide">
        <View style={[styles.backdrop, { backgroundColor: colors.veil }]}>
          <View
            style={[styles.modalCard, { backgroundColor: colors.card, borderColor: colors.line }]}
          >
            <Text style={[styles.cardTitle, { color: colors.ink }]}>Attach Warranty / Receipt</Text>
            <ScrollView style={styles.modalScroll} contentContainerStyle={styles.stackSm}>
              {documents.map((d) => (
                <Pressable
                  key={d.id}
                  onPress={() => {
                    if (docPickerTargetId !== null) {
                      void linkDocument(docPickerTargetId, d.id);
                    }
                    setDocPickerTargetId(null);
                  }}
                  style={[styles.docOption, { borderColor: colors.line }]}
                >
                  <Text style={[styles.bodyStrong, { color: colors.ink }]}>{d.title}</Text>
                  <Text style={[styles.caption, { color: colors.mute }]}>{d.docType}</Text>
                </Pressable>
              ))}
            </ScrollView>
            <Pressable onPress={() => setDocPickerTargetId(null)} style={styles.backBtn}>
              <Text style={[styles.bodyStrong, { color: colors.mute }]}>Close</Text>
            </Pressable>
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
  tabsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginBottom: spacing.md },
  tabChip: {
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
  },
  stack: { gap: spacing.sm, marginBottom: spacing.xl },
  stackSm: { gap: spacing.xs },
  card: {
    borderRadius: radius.card,
    borderWidth: 1,
    padding: spacing.md,
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  cardTitle: { ...typography.title2 },
  body: { ...typography.body },
  bodyStrong: { ...typography.bodyStrong },
  caption: { ...typography.caption },
  captionStrong: { ...typography.caption, fontWeight: '600' },
  inlineRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  input: {
    flex: 1,
    minHeight: 40,
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    ...typography.body,
  },
  addBtn: {
    width: 40,
    height: 40,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  rowGap: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  linkBtn: {
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  backdrop: { flex: 1, justifyContent: 'center', padding: spacing.lg },
  modalCard: {
    borderRadius: radius.card,
    borderWidth: 1,
    padding: spacing.lg,
    gap: spacing.sm,
    maxHeight: '80%',
  },
  modalScroll: { maxHeight: 300 },
  docOption: { borderWidth: 1, borderRadius: radius.sm, padding: spacing.md, gap: 2 },
});
