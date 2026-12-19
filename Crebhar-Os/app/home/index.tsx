import { useRouter } from 'expo-router';
import {
  CheckCircle2,
  Circle,
  FileText,
  Home,
  Pencil,
  Plus,
  Shield,
  Trash2,
} from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { ScreenContainer } from '@/components/ScreenContainer';
import { AppHeader, ConfirmSheet, EmptyState, FormSheet, InlineBanner } from '@/components/ui';
import { WorkspaceSwitcher } from '@/components/WorkspaceSwitcher';
import { useI18n } from '@/core/i18n';
import { radius, spacing, typography, useTheme } from '@/core/theme';
import { useHomeStore, type HomeItem, type HomeItemKind } from '@/features/home';
import { useVaultStore } from '@/features/vault';
import { expandWorkspaceIds, useWorkspacesStore } from '@/features/workspaces';

const KIND_TABS: { key: HomeItemKind; label: string; placeholder: string }[] = [
  { key: 'grocery', label: 'Grocery', placeholder: 'Item (e.g. Rice 5kg, Milk)' },
  { key: 'chore', label: 'Chores', placeholder: 'Chore (e.g. Laundry, Clean desk)' },
  { key: 'maintenance', label: 'Maintenance', placeholder: 'Service (e.g. AC Filter Clean)' },
  { key: 'warranty', label: 'Warranties', placeholder: 'Appliance (e.g. Laptop, Fridge)' },
];

export default function HomeScreen() {
  const { colors } = useTheme();
  const { t } = useI18n();
  const router = useRouter();

  const items = useHomeStore((s) => s.items);
  const addItem = useHomeStore((s) => s.addItem);
  const updateItem = useHomeStore((s) => s.updateItem);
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
  const [banner, setBanner] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  const [editingItem, setEditingItem] = useState<HomeItem | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editMeta, setEditMeta] = useState('');
  const [editDue, setEditDue] = useState('');
  const [editError, setEditError] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<number | null>(null);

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

  const activeTabMeta = KIND_TABS.find((item) => item.key === kind) ?? KIND_TABS[0]!;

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
      setBanner({ tone: 'success', text: 'Item saved.' });
    } catch (err) {
      setBanner({
        tone: 'error',
        text: err instanceof Error ? err.message : 'Could not save item.',
      });
    }
  };

  const handleSaveEdit = async () => {
    if (!editingItem) return;
    try {
      setEditError(null);
      await updateItem(editingItem.id, {
        title: editTitle,
        quantityOrCadence: editMeta.trim() || null,
        dueDate: editDue.trim() || null,
      });
      setEditingItem(null);
      setBanner({ tone: 'success', text: 'Item updated.' });
    } catch (err) {
      setEditError(err instanceof Error ? err.message : 'Could not update item.');
    }
  };

  return (
    <ScreenContainer>
      <AppHeader
        subtitle="Personal & Household"
        title={t('mod_home_title')}
        backLabel={t('common_back')}
      />

      <InlineBanner
        tone={banner?.tone}
        message={banner?.text ?? null}
        onDismiss={() => setBanner(null)}
      />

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
          style={[
            styles.input,
            { color: colors.ink, borderColor: colors.line, backgroundColor: colors.bg },
          ]}
        />
        <View style={styles.inlineRow}>
          <TextInput
            value={metaInput}
            onChangeText={setMetaInput}
            placeholder={kind === 'grocery' ? 'Qty (2kg)' : 'Cadence / Brand'}
            placeholderTextColor={colors.mute}
            returnKeyType="done"
            onSubmitEditing={() => void handleAdd()}
            style={[
              styles.input,
              { color: colors.ink, borderColor: colors.line, backgroundColor: colors.bg },
            ]}
          />
          {kind === 'maintenance' || kind === 'warranty' ? (
            <TextInput
              value={dueDateInput}
              onChangeText={setDueDateInput}
              placeholder="YYYY-MM-DD"
              placeholderTextColor={colors.mute}
              style={[
                styles.input,
                { color: colors.ink, borderColor: colors.line, backgroundColor: colors.bg },
              ]}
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
        <EmptyState
          icon={<Home size={26} color={colors.sun} />}
          title={`${activeTabMeta.label} is empty`}
          description="Add items above. Maintenance and warranty entries can link directly to receipts in Document Vault."
        />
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
                  <Pressable
                    onPress={() => {
                      setEditingItem(item);
                      setEditTitle(item.title);
                      setEditMeta(item.quantityOrCadence ?? '');
                      setEditDue(item.dueDate ?? '');
                      setEditError(null);
                    }}
                    hitSlop={8}
                  >
                    <Pencil size={15} color={colors.mute} />
                  </Pressable>
                  <Pressable onPress={() => setPendingDeleteId(item.id)} hitSlop={8}>
                    <Trash2 size={15} color={colors.bad} />
                  </Pressable>
                </View>
              </View>
            );
          })}
        </View>
      )}

      <FormSheet
        visible={docPickerTargetId !== null}
        title="Attach Warranty / Receipt"
        onClose={() => setDocPickerTargetId(null)}
        cancelLabel={t('common_close')}
      >
        <Pressable
          onPress={() => {
            if (docPickerTargetId !== null) void linkDocument(docPickerTargetId, null);
            setDocPickerTargetId(null);
          }}
          style={[styles.docOption, { borderColor: colors.line, backgroundColor: colors.bg }]}
        >
          <Text style={[styles.bodyStrong, { color: colors.mute }]}>Unlink Receipt</Text>
        </Pressable>
        {documents.length === 0 ? (
          <EmptyState
            icon={<Shield size={24} color={colors.accent} />}
            title="Vault is empty"
            description="Upload a bill or warranty card in Document Vault first."
            ctaLabel="Open Vault"
            onCtaPress={() => {
              setDocPickerTargetId(null);
              router.push('/vault');
            }}
          />
        ) : (
          documents.map((d) => (
            <Pressable
              key={d.id}
              onPress={() => {
                if (docPickerTargetId !== null) void linkDocument(docPickerTargetId, d.id);
                setDocPickerTargetId(null);
              }}
              style={[styles.docOption, { borderColor: colors.line, backgroundColor: colors.bg }]}
            >
              <Text style={[styles.bodyStrong, { color: colors.ink }]}>{d.title}</Text>
              <Text style={[styles.caption, { color: colors.mute }]}>{d.docType}</Text>
            </Pressable>
          ))
        )}
      </FormSheet>

      <FormSheet
        visible={editingItem !== null}
        title="Edit Item"
        onClose={() => setEditingItem(null)}
        errorText={editError}
        onPrimaryPress={() => void handleSaveEdit()}
      >
        <TextInput
          value={editTitle}
          onChangeText={setEditTitle}
          placeholder="Title"
          placeholderTextColor={colors.mute}
          style={[
            styles.input,
            { color: colors.ink, borderColor: colors.line, backgroundColor: colors.bg },
          ]}
        />
        <TextInput
          value={editMeta}
          onChangeText={setEditMeta}
          placeholder="Qty / Cadence / Brand"
          placeholderTextColor={colors.mute}
          style={[
            styles.input,
            { color: colors.ink, borderColor: colors.line, backgroundColor: colors.bg },
          ]}
        />
        <TextInput
          value={editDue}
          onChangeText={setEditDue}
          placeholder="Due date YYYY-MM-DD (optional)"
          placeholderTextColor={colors.mute}
          style={[
            styles.input,
            { color: colors.ink, borderColor: colors.line, backgroundColor: colors.bg },
          ]}
        />
      </FormSheet>

      <ConfirmSheet
        visible={pendingDeleteId !== null}
        title={t('common_delete_title')}
        message={t('common_delete_body')}
        onCancel={() => setPendingDeleteId(null)}
        onConfirm={() => {
          if (pendingDeleteId !== null) void deleteItem(pendingDeleteId);
          setPendingDeleteId(null);
        }}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  flexOne: { flex: 1 },
  tabsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginBottom: spacing.md },
  tabChip: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
  },
  stack: { gap: spacing.sm, marginBottom: spacing.xl },
  card: {
    borderRadius: radius.card,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.md,
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  bodyStrong: { ...typography.bodyStrong },
  caption: { ...typography.caption },
  inlineRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  input: {
    flex: 1,
    minHeight: 42,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    ...typography.body,
  },
  addBtn: {
    width: 42,
    height: 42,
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
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  captionStrong: { ...typography.caption, fontWeight: '600' },
  docOption: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.sm,
    padding: spacing.md,
    gap: 2,
  },
});
