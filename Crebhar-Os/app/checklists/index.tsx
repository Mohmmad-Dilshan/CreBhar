import { useRouter } from 'expo-router';
import {
  CheckCircle2,
  Circle,
  ClipboardCheck,
  FileCheck2,
  Link2,
  Plus,
  Printer,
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
  const { t } = useI18n();
  const router = useRouter();
  const checklists = useChecklistsStore((s) => s.checklists);
  const items = useChecklistsStore((s) => s.items);
  const createChecklist = useChecklistsStore((s) => s.createChecklist);
  const addItem = useChecklistsStore((s) => s.addItem);
  const toggleItemDone = useChecklistsStore((s) => s.toggleItemDone);
  const linkDocument = useChecklistsStore((s) => s.linkDocument);
  const deleteItem = useChecklistsStore((s) => s.deleteItem);
  const deleteChecklist = useChecklistsStore((s) => s.deleteChecklist);

  const documents = useVaultStore((s) => s.documents);
  const workspaces = useWorkspacesStore((s) => s.workspaces);
  const selectedWorkspaceId = useWorkspacesStore((s) => s.selectedWorkspaceId);

  const [newItemInputs, setNewItemInputs] = useState<Record<number, string>>({});
  const [linkItemTargetId, setLinkItemTargetId] = useState<number | null>(null);
  const [customTitle, setCustomTitle] = useState('');
  const [customModalOpen, setCustomModalOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const [pendingDeleteChecklistId, setPendingDeleteChecklistId] = useState<number | null>(null);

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
    setBanner({ tone: 'success', text: `Created "${tpl.title}" checklist.` });
  };

  const handleCreateCustom = async () => {
    try {
      setFormError(null);
      await createChecklist({
        workspaceId: activeWriteWsId,
        title: customTitle,
        templateKind: 'custom',
        initialItems: ['Primary Document', 'Verification Copy'],
      });
      setCustomTitle('');
      setCustomModalOpen(false);
      setBanner({ tone: 'success', text: 'Custom checklist created.' });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not create checklist.');
    }
  };

  const handleAddItem = async (checklistId: number) => {
    const title = (newItemInputs[checklistId] ?? '').trim();
    if (!title) return;
    try {
      await addItem(checklistId, title);
      setNewItemInputs((prev) => ({ ...prev, [checklistId]: '' }));
    } catch (err) {
      setBanner({
        tone: 'error',
        text: err instanceof Error ? err.message : 'Could not add checklist item.',
      });
    }
  };

  return (
    <ScreenContainer>
      <AppHeader
        subtitle="Vault Readiness"
        title={t('mod_checklists_title')}
        backLabel={t('common_back')}
        rightSlot={
          <Pressable
            onPress={() => {
              setFormError(null);
              setCustomModalOpen(true);
            }}
            style={[styles.addBtn, { backgroundColor: colors.accent }]}
          >
            <Plus size={18} color={colors.onAccent} />
          </Pressable>
        }
      />

      <InlineBanner
        tone={banner?.tone}
        message={banner?.text ?? null}
        onDismiss={() => setBanner(null)}
      />

      <WorkspaceSwitcher />

      <Text style={[styles.sectionSmall, { color: colors.mute }]}>TEMPLATES</Text>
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
        <EmptyState
          icon={<ClipboardCheck size={26} color={colors.ok} />}
          title="Ready-to-print doc packets"
          description="Pick a Job, KYC, Travel, or Admission template, link Vault documents, and print an A4 bundle in one tap."
          ctaLabel="Create Custom Checklist"
          onCtaPress={() => setCustomModalOpen(true)}
        />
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
                  <Pressable onPress={() => setPendingDeleteChecklistId(cl.id)} hitSlop={8}>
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
                                ? ' (EXPIRED)'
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
                        <Link2 size={13} color={colors.accent} />
                        <Text style={[styles.captionStrong, { color: colors.accent }]}>
                          {item.documentId ? 'Change' : 'Link'}
                        </Text>
                      </Pressable>
                      <Pressable
                        onPress={() => void deleteItem(item.id)}
                        hitSlop={8}
                        accessibilityLabel="Delete checklist item"
                      >
                        <Trash2 size={14} color={colors.mute} />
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
                    returnKeyType="done"
                    onSubmitEditing={() => void handleAddItem(cl.id)}
                    style={[
                      styles.inputInline,
                      { color: colors.ink, borderColor: colors.line, backgroundColor: colors.bg },
                    ]}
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
                      Print Bundle A4 ({summary.linkedDocIds.length} docs)
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            );
          })}
        </View>
      )}

      <FormSheet
        visible={linkItemTargetId !== null}
        title="Attach Vault Document"
        onClose={() => setLinkItemTargetId(null)}
        cancelLabel={t('common_close')}
      >
        <Pressable
          onPress={() => {
            if (linkItemTargetId !== null) void linkDocument(linkItemTargetId, null);
            setLinkItemTargetId(null);
          }}
          style={[styles.docOption, { borderColor: colors.line, backgroundColor: colors.bg }]}
        >
          <Text style={[styles.bodyStrong, { color: colors.mute }]}>Unlink Document</Text>
        </Pressable>
        {documents.length === 0 ? (
          <EmptyState
            icon={<Shield size={24} color={colors.accent} />}
            title="Vault is empty"
            description="Add a document in Document Vault first, then link it here."
            ctaLabel="Open Vault"
            onCtaPress={() => {
              setLinkItemTargetId(null);
              router.push('/vault');
            }}
          />
        ) : (
          documents.map((doc) => (
            <Pressable
              key={doc.id}
              onPress={() => {
                if (linkItemTargetId !== null) void linkDocument(linkItemTargetId, doc.id);
                setLinkItemTargetId(null);
              }}
              style={[styles.docOption, { borderColor: colors.line, backgroundColor: colors.bg }]}
            >
              <Text style={[styles.bodyStrong, { color: colors.ink }]}>{doc.title}</Text>
              <Text style={[styles.caption, { color: colors.mute }]}>
                {doc.docType}
                {doc.expiryDate ? ` · Exp ${doc.expiryDate}` : ''}
              </Text>
            </Pressable>
          ))
        )}
      </FormSheet>

      <FormSheet
        visible={customModalOpen}
        title="Custom Checklist"
        onClose={() => setCustomModalOpen(false)}
        errorText={formError}
        onPrimaryPress={() => void handleCreateCustom()}
      >
        <TextInput
          value={customTitle}
          onChangeText={setCustomTitle}
          placeholder="Checklist title (e.g. Passport Renewal)"
          placeholderTextColor={colors.mute}
          style={[
            styles.inputInline,
            { color: colors.ink, borderColor: colors.line, backgroundColor: colors.bg },
          ]}
        />
      </FormSheet>

      <ConfirmSheet
        visible={pendingDeleteChecklistId !== null}
        title={t('common_delete_title')}
        message="This checklist and all its items will be permanently removed."
        onCancel={() => setPendingDeleteChecklistId(null)}
        onConfirm={() => {
          if (pendingDeleteChecklistId !== null) void deleteChecklist(pendingDeleteChecklistId);
          setPendingDeleteChecklistId(null);
        }}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  flexOne: { flex: 1 },
  addBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: { ...typography.bodyStrong },
  sectionSmall: { ...typography.section, marginBottom: spacing.xs, marginLeft: spacing.xs },
  tplRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginBottom: spacing.md },
  tplChip: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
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
  rowGap: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingVertical: spacing.xs + 2,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  linkDocBtn: {
    borderWidth: StyleSheet.hairlineWidth,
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
    minHeight: 42,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    ...typography.body,
  },
  inlineBtn: {
    width: 42,
    height: 42,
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
  docOption: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.sm,
    padding: spacing.md,
    gap: 2,
  },
});
