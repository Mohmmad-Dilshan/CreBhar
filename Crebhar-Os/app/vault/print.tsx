import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Check, ChevronLeft, FileCheck2, Printer, Share2, ShieldAlert } from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { ScreenContainer } from '@/components/ScreenContainer';
import { VaultLockGate } from '@/components/VaultLockGate';
import { radius, spacing, typography, useTheme } from '@/core/theme';
import { triggerLightHaptic, triggerSelectionHaptic } from '@/core/utils/haptics';
import {
  createA4PdfFile,
  fileUriToDataUrl,
  printA4Html,
  shareLocalFile,
} from '@/core/utils/printPdf';
import { useProfileStore } from '@/features/profile';
import {
  buildEducationBundleA4Html,
  buildIdFrontBackA4Html,
  buildPassportPhotoSheetA4Html,
  buildProfileCardA4Html,
  buildSingleOrBundleA4Html,
  useVaultStore,
  type PrintableImageItem,
} from '@/features/vault';

type PrintLayoutKind = 'bundle' | 'id_front_back' | 'passport' | 'education' | 'profile_card';

const LAYOUT_OPTIONS: { id: PrintLayoutKind; title: string; subtitle: string }[] = [
  { id: 'bundle', title: 'Single / Bundle PDF', subtitle: '1 ya zyada docs ko A4 PDF banao' },
  { id: 'id_front_back', title: 'Aadhaar / PAN (A4)', subtitle: 'Front + Back ek hi A4 page par' },
  { id: 'passport', title: 'Passport Photo Sheet', subtitle: '4, 6 ya 8 photos ek A4 par' },
  { id: 'education', title: 'Education Bundle', subtitle: '10th/12th/Degree summary + marksheets' },
  { id: 'profile_card', title: 'Profile Card', subtitle: 'One-page resume / bio PDF' },
];

function PrintLabContent() {
  const { colors } = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ docId?: string; docIds?: string }>();

  const documents = useVaultStore((s) => s.documents);
  const files = useVaultStore((s) => s.files);
  const education = useVaultStore((s) => s.education);
  const profile = useProfileStore((s) => s.profile);
  const fields = useProfileStore((s) => s.fields);
  const hydrateProfile = useProfileStore((s) => s.hydrate);

  useEffect(() => {
    void hydrateProfile();
  }, [hydrateProfile]);

  const initialDocIds = useMemo(() => {
    if (params.docIds) {
      const ids = params.docIds
        .split(',')
        .map((s) => Number(s.trim()))
        .filter((n) => Number.isInteger(n) && n > 0);
      if (ids.length > 0) return ids;
    }
    const parsed = Number(params.docId);
    if (Number.isInteger(parsed) && parsed > 0) return [parsed];
    return documents[0] ? [documents[0].id] : [];
  }, [documents, params.docId, params.docIds]);

  const [layout, setLayout] = useState<PrintLayoutKind>('bundle');
  const [selectedDocIds, setSelectedDocIds] = useState<number[]>(initialDocIds);
  const [photoCount, setPhotoCount] = useState<4 | 6 | 8>(8);
  const [watermarkOn, setWatermarkOn] = useState(true);
  const [watermarkPurpose, setWatermarkPurpose] = useState('KYC verification');
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [confirmShareOpen, setConfirmShareOpen] = useState(false);

  const toggleDocSelection = (docId: number) => {
    void triggerSelectionHaptic();
    setSelectedDocIds((prev) =>
      prev.includes(docId) ? prev.filter((id) => id !== docId) : [...prev, docId]
    );
  };

  const collectPrintableImages = async (
    docIds: readonly number[]
  ): Promise<PrintableImageItem[]> => {
    const result: PrintableImageItem[] = [];
    for (const docId of docIds) {
      const doc = documents.find((d) => d.id === docId);
      if (!doc) continue;
      const pages = files
        .filter((f) => f.documentId === docId && !f.mime.includes('pdf'))
        .sort((a, b) => a.pageNo - b.pageNo);
      for (const page of pages) {
        const dataUrl = await fileUriToDataUrl(page.path, page.mime);
        if (dataUrl) {
          result.push({ title: doc.title, dataUrl });
        }
      }
    }
    return result;
  };

  const generateHtmlForSelectedLayout = async (): Promise<string | null> => {
    const wm = watermarkOn ? watermarkPurpose : null;

    if (layout === 'profile_card') {
      if (!profile) {
        setStatusMsg('Profile load ho rahi hai...');
        return null;
      }
      const photoUrl = profile.photoPath
        ? await fileUriToDataUrl(profile.photoPath, 'image/jpeg')
        : null;
      return buildProfileCardA4Html({
        profile,
        fields,
        education,
        photoDataUrl: photoUrl,
      });
    }

    if (layout === 'education') {
      const linkedDocIds = education
        .map((e) => e.documentId)
        .filter((id): id is number => id !== null);
      const docIdsToUse = selectedDocIds.length > 0 ? selectedDocIds : linkedDocIds;
      const images = await collectPrintableImages(docIdsToUse);
      return buildEducationBundleA4Html({
        ownerName: profile?.name ?? 'Crebhar Profile',
        education,
        images,
        watermarkPurpose: wm,
      });
    }

    const images = await collectPrintableImages(selectedDocIds);
    if (images.length === 0) {
      setStatusMsg('Kam se kam 1 image document select karo');
      return null;
    }

    if (layout === 'id_front_back') {
      const first = images[0];
      if (!first) return null;
      return buildIdFrontBackA4Html({
        title: first.title,
        frontDataUrl: first.dataUrl,
        backDataUrl: images[1]?.dataUrl ?? null,
        watermarkPurpose: wm,
      });
    }

    if (layout === 'passport') {
      const first = images[0];
      if (!first) return null;
      return buildPassportPhotoSheetA4Html({
        photoDataUrl: first.dataUrl,
        count: photoCount,
        watermarkPurpose: wm,
      });
    }

    return buildSingleOrBundleA4Html({
      title: images.length === 1 && images[0] ? images[0].title : 'Crebhar Document Bundle',
      images,
      watermarkPurpose: wm,
    });
  };

  const handlePrint = async () => {
    if (busy) return;
    setBusy(true);
    setStatusMsg(null);
    try {
      const html = await generateHtmlForSelectedLayout();
      if (html) {
        await printA4Html(html);
        void triggerLightHaptic();
      }
    } catch {
      setStatusMsg('Print dialog nahi khul paya');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmedSharePdf = async () => {
    setConfirmShareOpen(false);
    if (busy) return;
    setBusy(true);
    setStatusMsg(null);
    try {
      const html = await generateHtmlForSelectedLayout();
      if (!html) return;
      const pdfUri = await createA4PdfFile(html);
      await shareLocalFile(pdfUri, 'application/pdf', 'Crebhar A4 PDF Share');
      void triggerLightHaptic();
      setStatusMsg('PDF taiyaar ho gaya');
    } catch {
      setStatusMsg('PDF generate ya share fail ho gaya');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScreenContainer bottomInsetSpace={48}>
      <Pressable onPress={() => router.back()} style={styles.backRow}>
        <ChevronLeft size={20} color={colors.accent} />
        <Text style={[styles.backText, { color: colors.accent }]}>Vault</Text>
      </Pressable>

      <Text style={[styles.title, { color: colors.ink }]}>Print &amp; PDF Lab</Text>
      <Text style={[styles.subTitle, { color: colors.mute }]}>
        A4 print-ready layouts · Optional security watermark
      </Text>

      <Text style={[styles.sectionTitle, { color: colors.mute }]}>1. Layout Chuno</Text>
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
        {LAYOUT_OPTIONS.map((opt, idx) => {
          const active = layout === opt.id;
          return (
            <Pressable
              key={opt.id}
              onPress={() => {
                void triggerSelectionHaptic();
                setLayout(opt.id);
              }}
              style={[
                styles.layoutRow,
                idx > 0
                  ? { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line }
                  : null,
              ]}
            >
              <View style={{ flex: 1 }}>
                <Text style={[styles.rowTitle, { color: colors.ink }]}>{opt.title}</Text>
                <Text style={[styles.rowSub, { color: colors.mute }]}>{opt.subtitle}</Text>
              </View>
              {active ? <Check size={18} color={colors.accent} strokeWidth={2.5} /> : null}
            </Pressable>
          );
        })}
      </View>

      {layout === 'passport' ? (
        <View style={styles.countRow}>
          {([4, 6, 8] as const).map((cnt) => {
            const active = photoCount === cnt;
            return (
              <Pressable
                key={cnt}
                onPress={() => setPhotoCount(cnt)}
                style={[
                  styles.countChip,
                  {
                    backgroundColor: active ? colors.accent : colors.card,
                    borderColor: colors.line,
                  },
                ]}
              >
                <Text style={{ color: active ? colors.onAccent : colors.ink, fontWeight: '700' }}>
                  {cnt} Photos / A4
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      {layout !== 'profile_card' ? (
        <>
          <Text style={[styles.sectionTitle, { color: colors.mute }]}>
            2. Documents Select Karo ({selectedDocIds.length})
          </Text>
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
            {documents.length === 0 ? (
              <Text style={{ color: colors.mute }}>Vault me abhi koi document nahi hai.</Text>
            ) : (
              documents.map((doc, idx) => {
                const selected = selectedDocIds.includes(doc.id);
                return (
                  <Pressable
                    key={doc.id}
                    onPress={() => toggleDocSelection(doc.id)}
                    style={[
                      styles.layoutRow,
                      idx > 0
                        ? { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line }
                        : null,
                    ]}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.rowTitle, { color: colors.ink }]}>{doc.title}</Text>
                      <Text style={[styles.rowSub, { color: colors.mute }]}>{doc.docType}</Text>
                    </View>
                    <View
                      style={[
                        styles.checkPill,
                        {
                          backgroundColor: selected ? colors.accent : colors.bg,
                          borderColor: selected ? colors.accent : colors.line,
                        },
                      ]}
                    >
                      {selected ? (
                        <Check size={14} color={colors.onAccent} strokeWidth={2.6} />
                      ) : null}
                    </View>
                  </Pressable>
                );
              })
            )}
          </View>
        </>
      ) : null}

      {layout !== 'profile_card' ? (
        <>
          <Text style={[styles.sectionTitle, { color: colors.mute }]}>3. Watermark Safety</Text>
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
            <Pressable onPress={() => setWatermarkOn((v) => !v)} style={styles.switchRow}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.rowTitle, { color: colors.ink }]}>
                  Purpose Watermark Lagao
                </Text>
                <Text style={[styles.rowSub, { color: colors.mute }]}>
                  Misuse rokne ke liye page par date + purpose print hoga
                </Text>
              </View>
              <View
                style={[styles.track, { backgroundColor: watermarkOn ? colors.ok : colors.line }]}
              >
                <View
                  style={[
                    styles.thumb,
                    {
                      backgroundColor: colors.onAccent,
                      transform: [{ translateX: watermarkOn ? 20 : 0 }],
                    },
                  ]}
                />
              </View>
            </Pressable>

            {watermarkOn ? (
              <TextInput
                value={watermarkPurpose}
                onChangeText={setWatermarkPurpose}
                placeholder="Purpose (e.g. Bank KYC / SIM / Admission)"
                placeholderTextColor={colors.mute}
                style={[
                  styles.input,
                  { backgroundColor: colors.bg, color: colors.ink, borderColor: colors.line },
                ]}
              />
            ) : null}
          </View>
        </>
      ) : null}

      {statusMsg ? (
        <Text style={[styles.statusText, { color: colors.sun }]}>{statusMsg}</Text>
      ) : null}

      <View style={styles.actionsRow}>
        <Pressable
          disabled={busy}
          onPress={() => void handlePrint()}
          style={[
            styles.secondaryAction,
            { backgroundColor: colors.card, borderColor: colors.line },
          ]}
        >
          <Printer size={18} color={colors.accent} />
          <Text style={[styles.secondaryText, { color: colors.ink }]}>Print</Text>
        </Pressable>

        <Pressable
          disabled={busy}
          onPress={() => setConfirmShareOpen(true)}
          style={styles.primaryWrap}
        >
          <LinearGradient
            colors={[colors.accentGradientStart, colors.accentGradientEnd]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.primaryBtn}
          >
            <Share2 size={18} color={colors.onAccent} />
            <Text style={[styles.primaryText, { color: colors.onAccent }]}>PDF &amp; Share</Text>
          </LinearGradient>
        </Pressable>
      </View>

      <Modal
        visible={confirmShareOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setConfirmShareOpen(false)}
      >
        <View style={[styles.modalBackdrop, { backgroundColor: colors.veil }]}>
          <View
            style={[styles.confirmCard, { backgroundColor: colors.card, borderColor: colors.line }]}
          >
            <View style={[styles.warnIcon, { backgroundColor: colors.accentTint }]}>
              <ShieldAlert size={24} color={colors.accent} />
            </View>
            <Text style={[styles.confirmTitle, { color: colors.ink }]}>
              Share karne se pehle check karo
            </Text>
            <Text style={[styles.confirmBody, { color: colors.mute }]}>
              {watermarkOn && watermarkPurpose.trim()
                ? `Watermark active hai: "For ${watermarkPurpose.trim()} only". Kya PDF generate karke share karein?`
                : 'Watermark OFF hai. Personal ID bina watermark ke share karne ja rahe ho — confirm karo.'}
            </Text>
            <View style={styles.confirmBtns}>
              <Pressable onPress={() => setConfirmShareOpen(false)} style={styles.cancelBtn}>
                <Text style={{ color: colors.mute, fontWeight: '600' }}>Ruko</Text>
              </Pressable>
              <Pressable
                onPress={() => void handleConfirmedSharePdf()}
                style={[styles.okBtn, { backgroundColor: colors.accent }]}
              >
                <FileCheck2 size={16} color={colors.onAccent} />
                <Text style={{ color: colors.onAccent, fontWeight: '700' }}>Haan, Share karo</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
}

export default function PrintLabScreen() {
  return (
    <VaultLockGate>
      <PrintLabContent />
    </VaultLockGate>
  );
}

const styles = StyleSheet.create({
  backRow: {
    minHeight: spacing.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 2,
  },
  backText: {
    ...typography.bodyStrong,
  },
  title: {
    ...typography.largeTitle,
  },
  subTitle: {
    ...typography.caption,
    marginBottom: spacing.lg,
  },
  sectionTitle: {
    ...typography.section,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
    marginLeft: spacing.xs,
  },
  card: {
    borderRadius: radius.card,
    borderWidth: 1,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xs,
  },
  layoutRow: {
    minHeight: 56,
    paddingVertical: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  rowTitle: {
    ...typography.bodyStrong,
  },
  rowSub: {
    ...typography.caption,
    marginTop: 2,
  },
  countRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  countChip: {
    flex: 1,
    minHeight: spacing.minTouchTarget,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkPill: {
    width: 24,
    height: 24,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  switchRow: {
    minHeight: 58,
    paddingVertical: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  track: {
    width: 50,
    height: 30,
    borderRadius: radius.pill,
    padding: 2,
    justifyContent: 'center',
  },
  thumb: {
    width: 26,
    height: 26,
    borderRadius: radius.pill,
  },
  input: {
    minHeight: spacing.minTouchTarget,
    borderRadius: radius.sm,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.md,
    ...typography.body,
    fontSize: 15,
  },
  statusText: {
    ...typography.caption,
    fontWeight: '700',
    marginTop: spacing.md,
    textAlign: 'center',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.xl,
  },
  secondaryAction: {
    flex: 1,
    minHeight: 52,
    borderRadius: radius.row,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  secondaryText: {
    ...typography.bodyStrong,
  },
  primaryWrap: {
    flex: 1.4,
    borderRadius: radius.row,
    overflow: 'hidden',
  },
  primaryBtn: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  primaryText: {
    ...typography.bodyStrong,
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  confirmCard: {
    width: '100%',
    maxWidth: 370,
    borderRadius: radius.cardLg,
    borderWidth: 1,
    padding: spacing.xl,
    alignItems: 'center',
  },
  warnIcon: {
    width: 52,
    height: 52,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  confirmTitle: {
    ...typography.title2,
    textAlign: 'center',
  },
  confirmBody: {
    ...typography.body,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  confirmBtns: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.xl,
    alignItems: 'center',
  },
  cancelBtn: {
    minHeight: spacing.minTouchTarget,
    paddingHorizontal: spacing.lg,
    justifyContent: 'center',
  },
  okBtn: {
    minHeight: spacing.minTouchTarget,
    paddingHorizontal: spacing.xl,
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
});
