import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Camera,
  ChevronLeft,
  FileText,
  Folder,
  FolderPlus,
  GraduationCap,
  Image as ImageIcon,
  Lock,
  Plus,
  Printer,
  Search,
  Trash2,
  X,
} from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { ScreenContainer } from '@/components/ScreenContainer';
import { VaultLockGate } from '@/components/VaultLockGate';
import { classifyExpiryStatus, filterDocumentsByQuery } from '@/core/search';
import { formatMaskedLast4 } from '@/core/security';
import { radius, spacing, typography, useTheme } from '@/core/theme';
import { triggerLightHaptic, triggerSelectionHaptic } from '@/core/utils/haptics';
import { useVaultStore, type PickedPageInput, type VaultDocument } from '@/features/vault';

function VaultUnlockedContent() {
  const { colors } = useTheme();
  const router = useRouter();

  const folders = useVaultStore((s) => s.folders);
  const documents = useVaultStore((s) => s.documents);
  const files = useVaultStore((s) => s.files);
  const education = useVaultStore((s) => s.education);
  const error = useVaultStore((s) => s.error);

  const lockVault = useVaultStore((s) => s.lockVault);
  const addFolder = useVaultStore((s) => s.addFolder);
  const addDocument = useVaultStore((s) => s.addDocument);
  const deleteDocument = useVaultStore((s) => s.deleteDocument);
  const addPageToDocument = useVaultStore((s) => s.addPageToDocument);
  const moveDocumentPage = useVaultStore((s) => s.moveDocumentPage);
  const removeDocumentPage = useVaultStore((s) => s.removeDocumentPage);
  const addEducationEntry = useVaultStore((s) => s.addEducationEntry);
  const deleteEducationEntry = useVaultStore((s) => s.deleteEducationEntry);
  const clearError = useVaultStore((s) => s.clearError);

  const [section, setSection] = useState<'docs' | 'education'>('docs');
  const [selectedFolderId, setSelectedFolderId] = useState<number | null>(null);
  const [onlyExpiring, setOnlyExpiring] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [addDocOpen, setAddDocOpen] = useState(false);
  const [addFolderOpen, setAddFolderOpen] = useState(false);
  const [addEduOpen, setAddEduOpen] = useState(false);
  const [viewingDoc, setViewingDoc] = useState<VaultDocument | null>(null);

  // Add Document state
  const [docTitle, setDocTitle] = useState('');
  const [docType, setDocType] = useState('Identity / Marksheet');
  const [docFolderId, setDocFolderId] = useState<number | null>(null);
  const [docIssuer, setDocIssuer] = useState('');
  const [docExpiry, setDocExpiry] = useState('');
  const [docNumber, setDocNumber] = useState('');
  const [docTags, setDocTags] = useState('');
  const [docPages, setDocPages] = useState<PickedPageInput[]>([]);

  // Folder modal
  const [newFolderName, setNewFolderName] = useState('');
  // Education modal
  const [eduLevel, setEduLevel] = useState('BCA / Graduation');
  const [eduInstitute, setEduInstitute] = useState('');
  const [eduBoard, setEduBoard] = useState('');
  const [eduYear, setEduYear] = useState('');
  const [eduScore, setEduScore] = useState('');
  const [eduLinkedDocId, setEduLinkedDocId] = useState<number | null>(null);

  const folderNameById = useMemo(() => {
    const map = new Map<number, string>();
    folders.forEach((f) => map.set(f.id, f.name));
    return map;
  }, [folders]);

  const topLevelFolders = useMemo(() => folders.filter((f) => f.parentId === null), [folders]);

  const subFolders = useMemo(
    () => (selectedFolderId === null ? [] : folders.filter((f) => f.parentId === selectedFolderId)),
    [folders, selectedFolderId]
  );

  const expiringDocsCount = useMemo(
    () => documents.filter((d) => classifyExpiryStatus(d.expiryDate).isUrgent).length,
    [documents]
  );

  const visibleDocuments = useMemo(() => {
    const byQuery = filterDocumentsByQuery(documents, folderNameById, searchQuery);
    return byQuery.filter((doc) => {
      if (onlyExpiring && !classifyExpiryStatus(doc.expiryDate).isUrgent) {
        return false;
      }
      if (selectedFolderId !== null) {
        const validIds = new Set<number>([selectedFolderId]);
        folders.filter((f) => f.parentId === selectedFolderId).forEach((sf) => validIds.add(sf.id));
        if (!validIds.has(doc.folderId)) return false;
      }
      return true;
    });
  }, [documents, folderNameById, folders, onlyExpiring, searchQuery, selectedFolderId]);

  const pickFromCamera = async (onPick: (page: PickedPageInput) => void) => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) return;
    const res = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      quality: 0.85,
    });
    if (!res.canceled && res.assets[0]?.uri) {
      onPick({
        sourceUri: res.assets[0].uri,
        mime: res.assets[0].mimeType ?? 'image/jpeg',
        originalName: res.assets[0].fileName ?? undefined,
      });
    }
  };

  const pickFromGallery = async (onPickMany: (pages: PickedPageInput[]) => void) => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return;
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      quality: 0.85,
    });
    if (!res.canceled && res.assets.length > 0) {
      onPickMany(
        res.assets.map((a) => ({
          sourceUri: a.uri,
          mime: a.mimeType ?? 'image/jpeg',
          originalName: a.fileName ?? undefined,
        }))
      );
    }
  };

  const pickPdfOrDoc = async (onPickMany: (pages: PickedPageInput[]) => void) => {
    const res = await DocumentPicker.getDocumentAsync({
      type: ['application/pdf', 'image/*'],
      multiple: true,
      copyToCacheDirectory: true,
    });
    if (!res.canceled && res.assets.length > 0) {
      onPickMany(
        res.assets.map((a) => ({
          sourceUri: a.uri,
          mime: a.mimeType ?? 'application/pdf',
          originalName: a.name,
        }))
      );
    }
  };

  const handleCreateDoc = async () => {
    const targetFolder = docFolderId ?? selectedFolderId ?? folders[0]?.id;
    if (!targetFolder) return;
    const created = await addDocument({
      folderId: targetFolder,
      title: docTitle,
      docType,
      issuer: docIssuer,
      expiryDate: docExpiry,
      numberLast4: docNumber,
      tags: docTags,
      pages: docPages,
    });
    if (created) {
      void triggerLightHaptic();
      setDocTitle('');
      setDocIssuer('');
      setDocExpiry('');
      setDocNumber('');
      setDocTags('');
      setDocPages([]);
      setAddDocOpen(false);
    }
  };

  const handleCreateFolder = async () => {
    const created = await addFolder(newFolderName, selectedFolderId);
    if (created) {
      void triggerLightHaptic();
      setNewFolderName('');
      setAddFolderOpen(false);
    }
  };

  const handleCreateEdu = async () => {
    const created = await addEducationEntry({
      level: eduLevel,
      institute: eduInstitute,
      boardUniv: eduBoard,
      year: eduYear,
      score: eduScore,
      documentId: eduLinkedDocId,
    });
    if (created) {
      void triggerLightHaptic();
      setEduInstitute('');
      setEduBoard('');
      setEduYear('');
      setEduScore('');
      setEduLinkedDocId(null);
      setAddEduOpen(false);
    }
  };

  const viewingPages = useMemo(
    () =>
      viewingDoc
        ? files.filter((f) => f.documentId === viewingDoc.id).sort((a, b) => a.pageNo - b.pageNo)
        : [],
    [files, viewingDoc]
  );

  const inputStyle = [
    styles.input,
    { backgroundColor: colors.bg, color: colors.ink, borderColor: colors.line },
  ];

  return (
    <ScreenContainer bottomInsetSpace={48}>
      <View style={styles.topHeader}>
        <Pressable onPress={() => router.back()} style={styles.backRow}>
          <ChevronLeft size={20} color={colors.accent} />
          <Text style={[styles.backText, { color: colors.accent }]}>More</Text>
        </Pressable>

        <View style={styles.headerBtns}>
          <Pressable
            onPress={() => router.push('/vault/print')}
            style={[styles.lockBtn, { backgroundColor: colors.card, borderColor: colors.line }]}
          >
            <Printer size={15} color={colors.accent} />
            <Text style={[styles.lockBtnText, { color: colors.ink }]}>Print</Text>
          </Pressable>
          <Pressable
            onPress={() => {
              void triggerLightHaptic();
              lockVault();
            }}
            style={[styles.lockBtn, { backgroundColor: colors.card, borderColor: colors.line }]}
          >
            <Lock size={15} color={colors.ink} />
            <Text style={[styles.lockBtnText, { color: colors.ink }]}>Lock</Text>
          </Pressable>
          <Pressable
            onPress={() => {
              setDocFolderId(selectedFolderId ?? folders[0]?.id ?? null);
              setAddDocOpen(true);
            }}
            style={[styles.addBtn, { backgroundColor: colors.accent }]}
          >
            <Plus size={16} color={colors.onAccent} />
            <Text style={[styles.addBtnText, { color: colors.onAccent }]}>Add Doc</Text>
          </Pressable>
        </View>
      </View>

      <Text style={[styles.title, { color: colors.ink }]}>Document Vault</Text>
      <Text style={[styles.subTitle, { color: colors.mute }]}>
        App-private storage · Screenshots blocked · Last 4 only
      </Text>

      {error ? (
        <Pressable
          onPress={clearError}
          style={[styles.errBanner, { backgroundColor: colors.card, borderColor: colors.bad }]}
        >
          <Text style={{ color: colors.bad, fontWeight: '600' }}>{error}</Text>
        </Pressable>
      ) : null}

      <View style={[styles.segBar, { backgroundColor: colors.card, borderColor: colors.line }]}>
        <Pressable
          onPress={() => setSection('docs')}
          style={[styles.segBtn, section === 'docs' ? { backgroundColor: colors.accent } : null]}
        >
          <Text
            style={[styles.segText, { color: section === 'docs' ? colors.onAccent : colors.mute }]}
          >
            Documents ({documents.length})
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setSection('education')}
          style={[
            styles.segBtn,
            section === 'education' ? { backgroundColor: colors.accent } : null,
          ]}
        >
          <Text
            style={[
              styles.segText,
              { color: section === 'education' ? colors.onAccent : colors.mute },
            ]}
          >
            Education Timeline ({education.length})
          </Text>
        </Pressable>
      </View>

      {section === 'docs' ? (
        <>
          <View
            style={[styles.searchBox, { backgroundColor: colors.card, borderColor: colors.line }]}
          >
            <Search size={17} color={colors.mute} />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Title, tag, folder ya issuer khojo..."
              placeholderTextColor={colors.mute}
              style={[styles.searchInput, { color: colors.ink }]}
            />
            {searchQuery ? (
              <Pressable onPress={() => setSearchQuery('')}>
                <X size={16} color={colors.mute} />
              </Pressable>
            ) : null}
          </View>

          {expiringDocsCount > 0 ? (
            <Pressable
              onPress={() => setOnlyExpiring((v) => !v)}
              style={[
                styles.expiryBanner,
                {
                  backgroundColor: onlyExpiring ? colors.sun : colors.card,
                  borderColor: colors.sun,
                },
              ]}
            >
              <AlertTriangle size={17} color={onlyExpiring ? colors.onAccent : colors.sun} />
              <Text
                style={[
                  styles.expiryBannerText,
                  { color: onlyExpiring ? colors.onAccent : colors.ink },
                ]}
              >
                {expiringDocsCount} document 60 din ke andar expire / expired
              </Text>
            </Pressable>
          ) : null}

          <View style={styles.folderBarHead}>
            <Text style={[styles.sectionHeading, { color: colors.mute }]}>Folders</Text>
            <Pressable onPress={() => setAddFolderOpen(true)} style={styles.inlineLinkBtn}>
              <FolderPlus size={15} color={colors.accent} />
              <Text style={[styles.inlineLinkText, { color: colors.accent }]}>
                {selectedFolderId ? '+ Subfolder' : '+ Folder'}
              </Text>
            </Pressable>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.folderStrip}
          >
            <Pressable
              onPress={() => {
                void triggerSelectionHaptic();
                setSelectedFolderId(null);
              }}
              style={[
                styles.folderChip,
                {
                  backgroundColor: selectedFolderId === null ? colors.accent : colors.card,
                  borderColor: colors.line,
                },
              ]}
            >
              <Text
                style={[
                  styles.folderChipText,
                  { color: selectedFolderId === null ? colors.onAccent : colors.ink },
                ]}
              >
                All ({documents.length})
              </Text>
            </Pressable>

            {topLevelFolders.map((folder) => {
              const active = selectedFolderId === folder.id;
              return (
                <Pressable
                  key={folder.id}
                  onPress={() => {
                    void triggerSelectionHaptic();
                    setSelectedFolderId(folder.id);
                  }}
                  style={[
                    styles.folderChip,
                    {
                      backgroundColor: active ? colors.accent : colors.card,
                      borderColor: colors.line,
                    },
                  ]}
                >
                  <Folder size={14} color={active ? colors.onAccent : colors.accent} />
                  <Text
                    style={[
                      styles.folderChipText,
                      { color: active ? colors.onAccent : colors.ink },
                    ]}
                  >
                    {folder.name}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {subFolders.length > 0 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.folderStrip}
            >
              {subFolders.map((sf) => (
                <Pressable
                  key={sf.id}
                  onPress={() => setSelectedFolderId(sf.id)}
                  style={[styles.subFolderChip, { backgroundColor: colors.accentTint }]}
                >
                  <Text style={[styles.subFolderText, { color: colors.accent }]}>{sf.name}</Text>
                </Pressable>
              ))}
            </ScrollView>
          ) : null}

          {visibleDocuments.length === 0 ? (
            <View
              style={[styles.emptyCard, { backgroundColor: colors.card, borderColor: colors.line }]}
            >
              <FileText size={28} color={colors.mute} />
              <Text style={[styles.emptyTitle, { color: colors.ink }]}>Koi document nahi mila</Text>
              <Text style={[styles.emptySub, { color: colors.mute }]}>
                Upar &quot;Add Doc&quot; se Aadhaar, PAN, marksheet ya PDF private vault me jodo.
              </Text>
            </View>
          ) : (
            visibleDocuments.map((doc) => {
              const pageCount = files.filter((f) => f.documentId === doc.id).length;
              const exp = classifyExpiryStatus(doc.expiryDate);
              const masked = formatMaskedLast4(doc.numberLast4);
              const folderLabel = folderNameById.get(doc.folderId) ?? 'Folder';

              return (
                <Pressable
                  key={doc.id}
                  onPress={() => setViewingDoc(doc)}
                  style={[
                    styles.docCard,
                    { backgroundColor: colors.card, borderColor: colors.line },
                  ]}
                >
                  <View style={styles.docInfo}>
                    <Text style={[styles.docTitle, { color: colors.ink }]}>{doc.title}</Text>
                    <Text style={[styles.docMeta, { color: colors.mute }]}>
                      {folderLabel} · {pageCount} page{pageCount === 1 ? '' : 's'}
                      {masked ? ` · ${masked}` : ''}
                    </Text>
                  </View>

                  {exp.label && exp.isUrgent ? (
                    <View
                      style={[
                        styles.expPill,
                        {
                          backgroundColor: exp.bucket === 'expired' ? colors.bad : colors.sun,
                        },
                      ]}
                    >
                      <Text style={[styles.expPillText, { color: colors.onAccent }]}>
                        {exp.label}
                      </Text>
                    </View>
                  ) : null}
                </Pressable>
              );
            })
          )}
        </>
      ) : (
        <>
          <View style={styles.folderBarHead}>
            <Text style={[styles.sectionHeading, { color: colors.mute }]}>
              10th {'→'} 12th {'→'} Graduation
            </Text>
            <Pressable onPress={() => setAddEduOpen(true)} style={styles.inlineLinkBtn}>
              <Plus size={15} color={colors.accent} />
              <Text style={[styles.inlineLinkText, { color: colors.accent }]}>Add Education</Text>
            </Pressable>
          </View>

          {education.length === 0 ? (
            <View
              style={[styles.emptyCard, { backgroundColor: colors.card, borderColor: colors.line }]}
            >
              <GraduationCap size={28} color={colors.accent} />
              <Text style={[styles.emptyTitle, { color: colors.ink }]}>
                Education timeline khali hai
              </Text>
              <Text style={[styles.emptySub, { color: colors.mute }]}>
                10th, 12th, aur Graduation/Degree add karke marksheets link karo.
              </Text>
            </View>
          ) : (
            <View
              style={[
                styles.timelineCard,
                { backgroundColor: colors.card, borderColor: colors.line },
              ]}
            >
              {education.map((entry) => {
                const linkedDoc = entry.documentId
                  ? documents.find((d) => d.id === entry.documentId)
                  : undefined;
                return (
                  <View
                    key={entry.id}
                    style={[styles.timelineItem, { borderLeftColor: colors.accent }]}
                  >
                    <View style={styles.timelineRow}>
                      <View style={styles.timelineTextWrap}>
                        <Text style={[styles.eduLevel, { color: colors.ink }]}>
                          {entry.level} {entry.year ? `(${entry.year})` : ''}
                        </Text>
                        <Text style={[styles.eduInst, { color: colors.mute }]}>
                          {entry.institute}
                          {entry.boardUniv ? ` · ${entry.boardUniv}` : ''}
                        </Text>
                        {entry.score ? (
                          <Text style={[styles.eduScore, { color: colors.ok }]}>
                            Score: {entry.score} {entry.scoreType}
                          </Text>
                        ) : null}
                        {linkedDoc ? (
                          <Pressable
                            onPress={() => setViewingDoc(linkedDoc)}
                            style={[styles.linkedDocChip, { backgroundColor: colors.accentTint }]}
                          >
                            <FileText size={13} color={colors.accent} />
                            <Text style={[styles.linkedDocText, { color: colors.accent }]}>
                              {linkedDoc.title}
                            </Text>
                          </Pressable>
                        ) : null}
                      </View>

                      <Pressable
                        onPress={() => void deleteEducationEntry(entry.id)}
                        style={styles.delIconBtn}
                      >
                        <Trash2 size={16} color={colors.bad} />
                      </Pressable>
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </>
      )}

      {/* Add Document Modal */}
      <Modal
        visible={addDocOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setAddDocOpen(false)}
      >
        <View style={[styles.modalBackdrop, { backgroundColor: colors.veil }]}>
          <View style={[styles.modalSheet, { backgroundColor: colors.card }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.ink }]}>Naya Document</Text>
              <Pressable onPress={() => setAddDocOpen(false)}>
                <X size={20} color={colors.ink} />
              </Pressable>
            </View>

            <ScrollView style={styles.modalScroll} contentContainerStyle={styles.modalBody}>
              <TextInput
                value={docTitle}
                onChangeText={setDocTitle}
                placeholder="Title (e.g. 12th Marksheet, PAN Card)"
                placeholderTextColor={colors.mute}
                style={inputStyle}
              />

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.folderStrip}
              >
                {folders.map((f) => {
                  const active = (docFolderId ?? folders[0]?.id) === f.id;
                  return (
                    <Pressable
                      key={f.id}
                      onPress={() => setDocFolderId(f.id)}
                      style={[
                        styles.folderChip,
                        {
                          backgroundColor: active ? colors.accent : colors.bg,
                          borderColor: colors.line,
                        },
                      ]}
                    >
                      <Text
                        style={{ color: active ? colors.onAccent : colors.ink, fontWeight: '600' }}
                      >
                        {f.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              <TextInput
                value={docType}
                onChangeText={setDocType}
                placeholder="Type (Identity / Marksheet / Bill)"
                placeholderTextColor={colors.mute}
                style={inputStyle}
              />
              <TextInput
                value={docIssuer}
                onChangeText={setDocIssuer}
                placeholder="Issuer (CBSE / UIDAI / RTO)"
                placeholderTextColor={colors.mute}
                style={inputStyle}
              />
              <TextInput
                value={docNumber}
                onChangeText={setDocNumber}
                placeholder="Last 4 chars only (automatic mask)"
                placeholderTextColor={colors.mute}
                style={inputStyle}
              />
              <TextInput
                value={docExpiry}
                onChangeText={setDocExpiry}
                placeholder="Expiry date YYYY-MM-DD (optional)"
                placeholderTextColor={colors.mute}
                style={inputStyle}
              />
              <TextInput
                value={docTags}
                onChangeText={setDocTags}
                placeholder="Tags (comma separated)"
                placeholderTextColor={colors.mute}
                style={inputStyle}
              />

              <View style={styles.pickerActions}>
                <Pressable
                  onPress={() => void pickFromCamera((p) => setDocPages((prev) => [...prev, p]))}
                  style={[styles.pickBtn, { backgroundColor: colors.bg }]}
                >
                  <Camera size={16} color={colors.accent} />
                  <Text style={[styles.pickBtnText, { color: colors.ink }]}>Scan</Text>
                </Pressable>
                <Pressable
                  onPress={() =>
                    void pickFromGallery((ps) => setDocPages((prev) => [...prev, ...ps]))
                  }
                  style={[styles.pickBtn, { backgroundColor: colors.bg }]}
                >
                  <ImageIcon size={16} color={colors.accent} />
                  <Text style={[styles.pickBtnText, { color: colors.ink }]}>Gallery</Text>
                </Pressable>
                <Pressable
                  onPress={() => void pickPdfOrDoc((ps) => setDocPages((prev) => [...prev, ...ps]))}
                  style={[styles.pickBtn, { backgroundColor: colors.bg }]}
                >
                  <FileText size={16} color={colors.accent} />
                  <Text style={[styles.pickBtnText, { color: colors.ink }]}>PDF</Text>
                </Pressable>
              </View>

              {docPages.length > 0 ? (
                <Text style={[styles.pagesInfo, { color: colors.ok }]}>
                  {docPages.length} page(s) selected — private vault me copy honge
                </Text>
              ) : null}

              <Pressable onPress={() => void handleCreateDoc()} style={styles.saveWrap}>
                <LinearGradient
                  colors={[colors.accentGradientStart, colors.accentGradientEnd]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.saveBtn}
                >
                  <Text style={[styles.saveText, { color: colors.onAccent }]}>
                    Document Save Karo
                  </Text>
                </LinearGradient>
              </Pressable>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Add Folder / Subfolder Modal */}
      <Modal
        visible={addFolderOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setAddFolderOpen(false)}
      >
        <View style={[styles.modalBackdropCenter, { backgroundColor: colors.veil }]}>
          <View style={[styles.centerCard, { backgroundColor: colors.card }]}>
            <Text style={[styles.modalTitle, { color: colors.ink }]}>
              {selectedFolderId ? 'Naya Subfolder' : 'Naya Folder'}
            </Text>
            <TextInput
              value={newFolderName}
              onChangeText={setNewFolderName}
              placeholder="Folder naam"
              placeholderTextColor={colors.mute}
              style={[inputStyle, { marginTop: spacing.md }]}
            />
            <View style={styles.modalRowBtns}>
              <Pressable onPress={() => setAddFolderOpen(false)} style={styles.cancelLink}>
                <Text style={{ color: colors.mute, fontWeight: '600' }}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={() => void handleCreateFolder()}
                style={[styles.confirmSmallBtn, { backgroundColor: colors.accent }]}
              >
                <Text style={{ color: colors.onAccent, fontWeight: '700' }}>Banao</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Add Education Modal */}
      <Modal
        visible={addEduOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setAddEduOpen(false)}
      >
        <View style={[styles.modalBackdrop, { backgroundColor: colors.veil }]}>
          <View style={[styles.modalSheet, { backgroundColor: colors.card }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.ink }]}>Education Add Karo</Text>
              <Pressable onPress={() => setAddEduOpen(false)}>
                <X size={20} color={colors.ink} />
              </Pressable>
            </View>
            <ScrollView style={styles.modalScroll} contentContainerStyle={styles.modalBody}>
              <TextInput
                value={eduLevel}
                onChangeText={setEduLevel}
                placeholder="Level (10th / 12th / BCA)"
                placeholderTextColor={colors.mute}
                style={inputStyle}
              />
              <TextInput
                value={eduInstitute}
                onChangeText={setEduInstitute}
                placeholder="School / College naam"
                placeholderTextColor={colors.mute}
                style={inputStyle}
              />
              <TextInput
                value={eduBoard}
                onChangeText={setEduBoard}
                placeholder="Board / University"
                placeholderTextColor={colors.mute}
                style={inputStyle}
              />
              <TextInput
                value={eduYear}
                onChangeText={setEduYear}
                placeholder="Passing year (e.g. 2026)"
                placeholderTextColor={colors.mute}
                style={inputStyle}
              />
              <TextInput
                value={eduScore}
                onChangeText={setEduScore}
                placeholder="Score (% ya CGPA)"
                placeholderTextColor={colors.mute}
                style={inputStyle}
              />

              {documents.length > 0 ? (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.folderStrip}
                >
                  {documents.map((d) => {
                    const active = eduLinkedDocId === d.id;
                    return (
                      <Pressable
                        key={d.id}
                        onPress={() => setEduLinkedDocId(active ? null : d.id)}
                        style={[
                          styles.folderChip,
                          {
                            backgroundColor: active ? colors.accent : colors.bg,
                            borderColor: colors.line,
                          },
                        ]}
                      >
                        <Text
                          style={{ color: active ? colors.onAccent : colors.ink, fontSize: 13 }}
                        >
                          {d.title}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              ) : null}

              <Pressable onPress={() => void handleCreateEdu()} style={styles.saveWrap}>
                <LinearGradient
                  colors={[colors.accentGradientStart, colors.accentGradientEnd]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.saveBtn}
                >
                  <Text style={[styles.saveText, { color: colors.onAccent }]}>Save Education</Text>
                </LinearGradient>
              </Pressable>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Multi-Page Document Viewer Modal */}
      <Modal
        visible={viewingDoc !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setViewingDoc(null)}
      >
        {viewingDoc ? (
          <View style={[styles.modalBackdrop, { backgroundColor: colors.veil }]}>
            <View style={[styles.modalSheet, { backgroundColor: colors.card }]}>
              <View style={styles.modalHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.modalTitle, { color: colors.ink }]}>{viewingDoc.title}</Text>
                  <Text style={{ color: colors.mute, fontSize: 13 }}>
                    {viewingDoc.docType}
                    {viewingDoc.numberLast4
                      ? ` · ${formatMaskedLast4(viewingDoc.numberLast4)}`
                      : ''}
                  </Text>
                </View>
                <Pressable
                  onPress={() => {
                    const id = viewingDoc.id;
                    setViewingDoc(null);
                    router.push(`/vault/print?docId=${id}`);
                  }}
                  style={styles.delIconBtn}
                >
                  <Printer size={18} color={colors.accent} />
                </Pressable>
                <Pressable
                  onPress={() => {
                    const id = viewingDoc.id;
                    setViewingDoc(null);
                    void deleteDocument(id);
                  }}
                  style={styles.delIconBtn}
                >
                  <Trash2 size={18} color={colors.bad} />
                </Pressable>
                <Pressable onPress={() => setViewingDoc(null)} style={styles.delIconBtn}>
                  <X size={20} color={colors.ink} />
                </Pressable>
              </View>

              <ScrollView style={styles.modalScroll} contentContainerStyle={styles.modalBody}>
                {viewingPages.length === 0 ? (
                  <Text style={{ color: colors.mute }}>Abhi koi page attached nahi hai.</Text>
                ) : (
                  viewingPages.map((page, index) => {
                    const isPdf = page.mime.includes('pdf') || page.path.endsWith('.pdf');
                    return (
                      <View
                        key={page.id}
                        style={[
                          styles.pageCard,
                          { backgroundColor: colors.bg, borderColor: colors.line },
                        ]}
                      >
                        <View style={styles.pageHead}>
                          <Text style={{ color: colors.ink, fontWeight: '700' }}>
                            Page {index + 1}
                          </Text>
                          <View style={styles.pageActions}>
                            <Pressable
                              disabled={index === 0}
                              onPress={() => void moveDocumentPage(viewingDoc.id, page.id, 'up')}
                              style={styles.pageActBtn}
                            >
                              <ArrowUp size={16} color={index === 0 ? colors.mute : colors.ink} />
                            </Pressable>
                            <Pressable
                              disabled={index === viewingPages.length - 1}
                              onPress={() => void moveDocumentPage(viewingDoc.id, page.id, 'down')}
                              style={styles.pageActBtn}
                            >
                              <ArrowDown
                                size={16}
                                color={index === viewingPages.length - 1 ? colors.mute : colors.ink}
                              />
                            </Pressable>
                            <Pressable
                              onPress={() => void removeDocumentPage(page.id)}
                              style={styles.pageActBtn}
                            >
                              <Trash2 size={15} color={colors.bad} />
                            </Pressable>
                          </View>
                        </View>

                        {isPdf ? (
                          <Pressable
                            onPress={() => {
                              try {
                                void new File(page.path).preview();
                              } catch {
                                // Ignore preview unsupported error
                              }
                            }}
                            style={[styles.pdfPreviewBox, { backgroundColor: colors.card }]}
                          >
                            <FileText size={24} color={colors.accent} />
                            <Text style={{ color: colors.accent, fontWeight: '700' }}>
                              PDF Page — Tap karke kholo
                            </Text>
                          </Pressable>
                        ) : (
                          <Image
                            source={{ uri: page.path }}
                            style={styles.pageImage}
                            contentFit="contain"
                          />
                        )}
                      </View>
                    );
                  })
                )}

                <View style={styles.pickerActions}>
                  <Pressable
                    onPress={() =>
                      void pickFromCamera((p) => void addPageToDocument(viewingDoc.id, p))
                    }
                    style={[styles.pickBtn, { backgroundColor: colors.bg }]}
                  >
                    <Camera size={16} color={colors.accent} />
                    <Text style={[styles.pickBtnText, { color: colors.ink }]}>+ Camera</Text>
                  </Pressable>
                  <Pressable
                    onPress={() =>
                      void pickPdfOrDoc((ps) => {
                        ps.forEach((p) => void addPageToDocument(viewingDoc.id, p));
                      })
                    }
                    style={[styles.pickBtn, { backgroundColor: colors.bg }]}
                  >
                    <FileText size={16} color={colors.accent} />
                    <Text style={[styles.pickBtnText, { color: colors.ink }]}>+ File/PDF</Text>
                  </Pressable>
                </View>
              </ScrollView>
            </View>
          </View>
        ) : null}
      </Modal>
    </ScreenContainer>
  );
}

export default function VaultScreen() {
  return (
    <VaultLockGate>
      <VaultUnlockedContent />
    </VaultLockGate>
  );
}

const styles = StyleSheet.create({
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  backRow: {
    minHeight: spacing.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  backText: {
    ...typography.bodyStrong,
  },
  headerBtns: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  lockBtn: {
    minHeight: 38,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  lockBtnText: {
    ...typography.caption,
    fontWeight: '700',
  },
  addBtn: {
    minHeight: 38,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  addBtnText: {
    ...typography.caption,
    fontWeight: '700',
  },
  title: {
    ...typography.largeTitle,
  },
  subTitle: {
    ...typography.caption,
    marginBottom: spacing.lg,
  },
  errBanner: {
    borderRadius: radius.sm,
    borderWidth: 1,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  segBar: {
    flexDirection: 'row',
    borderRadius: radius.row,
    borderWidth: 1,
    padding: 4,
    marginBottom: spacing.md,
  },
  segBtn: {
    flex: 1,
    minHeight: 40,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segText: {
    ...typography.caption,
    fontWeight: '700',
  },
  searchBox: {
    minHeight: spacing.minTouchTarget,
    borderRadius: radius.row,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  searchInput: {
    flex: 1,
    ...typography.body,
    fontSize: 15,
  },
  expiryBanner: {
    borderRadius: radius.row,
    borderWidth: 1,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  expiryBannerText: {
    ...typography.caption,
    fontWeight: '700',
    flex: 1,
  },
  folderBarHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  sectionHeading: {
    ...typography.section,
  },
  inlineLinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 32,
  },
  inlineLinkText: {
    ...typography.caption,
    fontWeight: '700',
  },
  folderStrip: {
    gap: spacing.sm,
    paddingBottom: spacing.md,
  },
  folderChip: {
    minHeight: 38,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  folderChipText: {
    ...typography.caption,
    fontWeight: '600',
  },
  subFolderChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.pill,
  },
  subFolderText: {
    ...typography.caption,
    fontWeight: '700',
  },
  emptyCard: {
    borderRadius: radius.card,
    borderWidth: 1,
    padding: spacing.xxl,
    alignItems: 'center',
    gap: spacing.sm,
  },
  emptyTitle: {
    ...typography.title2,
  },
  emptySub: {
    ...typography.body,
    textAlign: 'center',
  },
  docCard: {
    borderRadius: radius.row,
    borderWidth: 1,
    padding: spacing.lg,
    marginBottom: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  docInfo: {
    flex: 1,
  },
  docTitle: {
    ...typography.bodyStrong,
  },
  docMeta: {
    ...typography.caption,
    marginTop: 2,
  },
  expPill: {
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
  },
  expPillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  timelineCard: {
    borderRadius: radius.card,
    borderWidth: 1,
    padding: spacing.lg,
    gap: spacing.md,
  },
  timelineItem: {
    borderLeftWidth: 2,
    paddingLeft: spacing.md,
  },
  timelineRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  timelineTextWrap: {
    flex: 1,
    gap: 2,
  },
  eduLevel: {
    ...typography.bodyStrong,
  },
  eduInst: {
    ...typography.caption,
  },
  eduScore: {
    ...typography.caption,
    fontWeight: '700',
  },
  linkedDocChip: {
    alignSelf: 'flex-start',
    marginTop: spacing.xs,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  linkedDocText: {
    fontSize: 12,
    fontWeight: '700',
  },
  delIconBtn: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalBackdropCenter: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  centerCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: radius.card,
    padding: spacing.xl,
  },
  modalSheet: {
    maxHeight: '88%',
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    padding: spacing.xl,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  modalTitle: {
    ...typography.title2,
  },
  modalScroll: {
    flexGrow: 0,
  },
  modalBody: {
    gap: spacing.sm,
    paddingBottom: spacing.xl,
  },
  input: {
    minHeight: spacing.minTouchTarget,
    borderRadius: radius.sm,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    ...typography.body,
    fontSize: 15,
  },
  pickerActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  pickBtn: {
    flex: 1,
    minHeight: spacing.minTouchTarget,
    borderRadius: radius.row,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  pickBtnText: {
    ...typography.caption,
    fontWeight: '700',
  },
  pagesInfo: {
    ...typography.caption,
    fontWeight: '700',
  },
  saveWrap: {
    marginTop: spacing.sm,
    borderRadius: radius.row,
    overflow: 'hidden',
  },
  saveBtn: {
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveText: {
    ...typography.bodyStrong,
  },
  modalRowBtns: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.lg,
  },
  cancelLink: {
    minHeight: spacing.minTouchTarget,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  confirmSmallBtn: {
    minHeight: 42,
    paddingHorizontal: spacing.xl,
    borderRadius: radius.pill,
    justifyContent: 'center',
  },
  pageCard: {
    borderRadius: radius.row,
    borderWidth: 1,
    padding: spacing.md,
    gap: spacing.sm,
  },
  pageHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  pageActions: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  pageActBtn: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pageImage: {
    width: '100%',
    height: 220,
    borderRadius: radius.sm,
  },
  pdfPreviewBox: {
    height: 110,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
});
