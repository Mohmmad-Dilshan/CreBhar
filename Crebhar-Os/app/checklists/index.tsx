import { useRouter } from 'expo-router';
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  ClipboardCheck,
  FileCheck2,
  Link2,
  Plus,
  Printer,
  Trash2,
} from 'lucide-react-native';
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
import { triggerLightHaptic } from '@/core/utils/haptics';
import {
  CHECKLIST_TEMPLATES,
  computeChecklistSummary,
  evaluateChecklistDocReadiness,
  useChecklistsStore,
  type ChecklistTemplateDef,
} from '@/features/checklists';
import { useVaultStore } from '@/features/vault';
import { expandWorkspaceIds, useWorkspacesStore } from '@/features/workspaces';

export default function ChecklistsScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const checklists = useChecklistsStore((s) => s.checklists);
  const items = useChecklistsStore((s) => s.items);
  const createChecklist = useChecklistsStore((s) => s.createChecklist);
  const addItem = useChecklistsStore((s) => s.addItem);
  const toggleItemDone = useChecklistsStore((s) => s.toggleItemDone);
  const linkDocument = useChecklistsStore((s) => s.linkDocument);
  const deleteChecklist = useChecklistsStore((s) => s.deleteChecklist);

  const documents = useVaultStore((s) => s.documents);
  const workspaces = useWorkspacesStore((s) => s.workspaces);
  const selectedWorkspaceId = useWorkspacesStore((s) => s.selectedWorkspaceId);

  const [newItemInputs, setNewItemInputs] = useState<Record<number, string>>({});
  const [linkItemTargetId, setLinkItemTargetId] = useState<number | null>(null);
  const [customTitle, setCustomTitle] = useState('');
  const [customModalOpen, setCustomModalOpen] = useState(false);

  const expandedIds = useMemo(
    () => expandWorkspaceIds(selectedWorkspaceId, workspaces),
    [selectedWorkspaceId, workspaces]
  );

  const activeWriteWsId = useMemo(() => {
    if (selectedWorkspaceId !== null) return selectedWorkspaceId;
    return workspaces.find((w) => !w.archived)?.id ?? 1;
  }, [selectedWorkspaceId, workspaces]);

  const scopedChecklists = useMemo(() => {
    if (!expandedIds) return checklists;
    const allowed = new Set(expandedIds);
    return checklists.filter((c) => allowed.has(c.workspaceId));
  }, [checklists, expandedIds]);

  const docMetadataList = useMemo(
    () =>
      documents.map((d) => ({
        id: d.id,
        title: d.title,
        expiryDate: d.expiryDate,
      })),
    [documents]
  );

  const handleInstantiateTemplate = async (tpl: ChecklistTemplateDef) => {
    void triggerLightHaptic();
    await createChecklist({
      workspaceId: activeWriteWsId,
      title: tpl.title,
      templateKind: tpl.kind,
      initialItems: tpl.items,
    });
  };

  const handleCreateCustom = async () => {
    try {
      await createChecklist({
        workspaceId: activeWriteWsId,
        title: customTitle,
        templateKind: 'custom',
        initialItems: ['Primary Document', 'Verification Copy'],
      });
      setCustomTitle('');
      setCustomModalOpen(false);
    } catch (err) {
      Alert.alert('Checklist', err instanceof Error ? err.message : 'Create nahi ho paya');
    }
  };

  const handleAddItem = async (checklistId: number) => {
    const title = (newItemInputs[checklistId] ?? '').trim();
    if (!title) return;
    await addItem(checklistId, title);
    setNewItemInputs((prev) => ({ ...prev, [checklistId]: '' }));
  };

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} accessibilityLabel="Back">
          <ArrowLeft size={20} color={colors.ink} />
        </Pressable>
        <View style={styles.flexOne}>
          <Text style={[styles.eyebrow, { color: colors.mute }]}>Vault Readiness</Text>
          <Text style={[styles.title, { color: colors.ink }]}>Doc Checklists</Text>
        </View>
        <Pressable
          onPress={() => setCustomModalOpen(true)}
          style={[styles.addBtn, { backgroundColor: colors.accent }]}
        >
          <Plus size={18} color={colors.onAccent} />
          <Text style={[styles.btnText, { color: colors.onAccent }]}>Custom</Text>
        </Pressable>
      </View>

      <WorkspaceSwitcher />

      {/* Template Quick Creator */}
      <Text style={[styles.sectionSmall, { color: colors.mute }]}>1-Tap Templates:</Text>
      <View style={styles.tplRow}>
        {CHECKLIST_TEMPLATES.map((tpl) => (
          <Pressable
            key={tpl.kind}
            onPress={() => void handleInstantiateTemplate(tpl)}
            style={[styles.tplChip, { backgroundColor: colors.card, borderColor: colors.line }]}
          >
            <Plus size={14} color={colors.accent} />
            <Text style={[styles.captionStrong, { color: colors.ink }]}>{tpl.title}</Text>
          </Pressable>
        ))}
      </View>

      {scopedChecklists.length === 0 ? (
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
          <ClipboardCheck size={28} color={colors.accent} />
          <Text style={[styles.cardTitle, { color: colors.ink }]}>Ready-to-Print Packets</Text>
          <Text style={[styles.body, { color: colors.mute }]}>
            Job, Bank KYC, Travel ya College Admission template pick karo, Vault docs link karo aur
            ek tap me A4 bundle print karo!
          </Text>
        </View>
      ) : (
        <View style={styles.stack}>
          {scopedChecklists.map((cl) => {
            const clItems = items.filter((i) => i.checklistId === cl.id);
            const summary = computeChecklistSummary(cl, clItems, docMetadataList);

            return (
              <View
                key={cl.id}
                style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}
              >
                <View style={styles.rowBetween}>
                  <View style={styles.flexOne}>
                    <Text style={[styles.cardTitle, { color: colors.ink }]}>{cl.title}</Text>
                    <Text style={[styles.caption, { color: colors.mute }]}>
                      {summary.doneCount}/{summary.totalCount} checked ·{' '}
                      {summary.linkedDocIds.length} linked docs
                      {summary.expiredCount > 0 ? ` · ${summary.expiredCount} issue` : ''}
                      {summary.warningCount > 0 ? ` · ${summary.warningCount} expiring` : ''}
                    </Text>
                  </View>
                  <Pressable onPress={() => void deleteChecklist(cl.id)} hitSlop={8}>
                    <Trash2 size={16} color={colors.bad} />
                  </Pressable>
                </View>

                {clItems.map((item) => {
                  const readiness = evaluateChecklistDocReadiness(item, docMetadataList);
                  const badgeColor =
                    readiness.state === 'expired' || readiness.state === 'missing_doc'
                      ? colors.bad
                      : readiness.state === 'expiring_soon'
                        ? colors.sun
                        : readiness.state === 'ready'
                          ? colors.ok
                          : colors.mute;

                  return (
                    <View key={item.id} style={[styles.itemRow, { borderColor: colors.line }]}>
                      <Pressable
                        onPress={() => void toggleItemDone(item.id)}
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
                              styles.body,
                              {
                                color: item.done ? colors.mute : colors.ink,
                                textDecorationLine: item.done ? 'line-through' : 'none',
                              },
                            ]}
                          >
                            {item.title}
                          </Text>
                          {readiness.docTitle ? (
                            <Text style={[styles.caption, { color: badgeColor }]}>
                              <FileCheck2 size={11} color={badgeColor} /> {readiness.docTitle}
                              {readiness.state === 'expired'
                                ? ' (EXPIRED!)'
                                : readiness.state === 'expiring_soon'
                                  ? ` (${readiness.daysLeft}d left)`
                                  : ' (Ready)'}
                            </Text>
                          ) : null}
                        </View>
                      </Pressable>
                      <Pressable
                        onPress={() => setLinkItemTargetId(item.id)}
                        style={[styles.linkDocBtn, { borderColor: colors.line }]}
                      >
                        <Link2 size={14} color={colors.accent} />
                        <Text style={[styles.captionStrong, { color: colors.accent }]}>
                          {item.documentId ? 'Change' : 'Link Doc'}
                        </Text>
                      </Pressable>
                    </View>
                  );
                })}

                <View style={styles.inlineRow}>
                  <TextInput
                    value={newItemInputs[cl.id] ?? ''}
                    onChangeText={(txt) => setNewItemInputs((prev) => ({ ...prev, [cl.id]: txt }))}
                    placeholder="Add extra item..."
                    placeholderTextColor={colors.mute}
                    style={[styles.inputInline, { color: colors.ink, borderColor: colors.line }]}
                  />
                  <Pressable
                    onPress={() => void handleAddItem(cl.id)}
                    style={[styles.inlineBtn, { backgroundColor: colors.accentTint }]}
                  >
                    <Plus size={16} color={colors.accent} />
                  </Pressable>
                </View>

                {summary.linkedDocIds.length > 0 ? (
                  <Pressable
                    onPress={() =>
                      router.push({
                        pathname: '/vault/print',
                        params: { docIds: summary.linkedDocIds.join(',') },
                      })
                    }
                    style={[styles.printBundleBtn, { backgroundColor: colors.accent }]}
                  >
                    <Printer size={16} color={colors.onAccent} />
                    <Text style={[styles.btnText, { color: colors.onAccent }]}>
                      Print Linked Bundle A4 ({summary.linkedDocIds.length} docs)
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            );
          })}
        </View>
      )}

      {/* Document Picker Modal */}
      <Modal visible={linkItemTargetId !== null} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View
            style={[styles.modalCard, { backgroundColor: colors.card, borderColor: colors.line }]}
          >
            <Text style={[styles.cardTitle, { color: colors.ink }]}>Attach Vault Document</Text>
            <ScrollView style={styles.modalScroll} contentContainerStyle={styles.stackSm}>
              <Pressable
                onPress={() => {
                  if (linkItemTargetId !== null) {
                    void linkDocument(linkItemTargetId, null);
                  }
                  setLinkItemTargetId(null);
                }}
                style={[styles.docOption, { borderColor: colors.line }]}
              >
                <Text style={[styles.bodyStrong, { color: colors.mute }]}>Unlink Document</Text>
              </Pressable>
              {documents.length === 0 ? (
                <Text style={[styles.caption, { color: colors.mute }]}>
                  Vault me pehle koi document add karo.
                </Text>
              ) : (
                documents.map((doc) => (
                  <Pressable
                    key={doc.id}
                    onPress={() => {
                      if (linkItemTargetId !== null) {
                        void linkDocument(linkItemTargetId, doc.id);
                      }
                      setLinkItemTargetId(null);
                    }}
                    style={[styles.docOption, { borderColor: colors.line }]}
                  >
                    <Text style={[styles.bodyStrong, { color: colors.ink }]}>{doc.title}</Text>
                    <Text style={[styles.caption, { color: colors.mute }]}>
                      {doc.docType}
                      {doc.expiryDate ? ` · Exp ${doc.expiryDate}` : ''}
                    </Text>
                  </Pressable>
                ))
              )}
            </ScrollView>
            <Pressable onPress={() => setLinkItemTargetId(null)} style={styles.backBtn}>
              <Text style={[styles.bodyStrong, { color: colors.mute }]}>Close</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* Custom Checklist Modal */}
      <Modal visible={customModalOpen} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View
            style={[styles.modalCard, { backgroundColor: colors.card, borderColor: colors.line }]}
          >
            <Text style={[styles.cardTitle, { color: colors.ink }]}>Custom Doc Checklist</Text>
            <TextInput
              value={customTitle}
              onChangeText={setCustomTitle}
              placeholder="Checklist title (e.g. Passport Renewal)"
              placeholderTextColor={colors.mute}
              style={[styles.inputInline, { color: colors.ink, borderColor: colors.line }]}
            />
            <View style={styles.rowBetween}>
              <Pressable onPress={() => setCustomModalOpen(false)} style={styles.backBtn}>
                <Text style={[styles.bodyStrong, { color: colors.mute }]}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={() => void handleCreateCustom()}
                style={[styles.addBtn, { backgroundColor: colors.accent }]}
              >
                <Text style={[styles.btnText, { color: colors.onAccent }]}>Create</Text>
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
  addBtn: {
    minHeight: 40,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  btnText: { ...typography.bodyStrong },
  sectionSmall: { ...typography.caption, fontWeight: '600', marginBottom: spacing.xs },
  tplRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginBottom: spacing.md },
  tplChip: {
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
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
  rowGap: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingVertical: spacing.xs,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  linkDocBtn: {
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  inlineRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  inputInline: {
    flex: 1,
    minHeight: 40,
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    ...typography.body,
  },
  inlineBtn: {
    width: 40,
    height: 40,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  printBundleBtn: {
    minHeight: 44,
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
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
    maxHeight: '80%',
  },
  modalScroll: { maxHeight: 340 },
  docOption: {
    borderWidth: 1,
    borderRadius: radius.sm,
    padding: spacing.md,
    gap: 2,
  },
});
