import { useRouter } from 'expo-router';
import {
  Award,
  BookOpen,
  Briefcase,
  FileText,
  GraduationCap,
  Link2,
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
import { formatLocalDateKey } from '@/core/utils/date';
import { computeSubjectHoursProgress, useStudyStore } from '@/features/study';
import { useVaultStore } from '@/features/vault';
import { expandWorkspaceIds, useWorkspacesStore } from '@/features/workspaces';

type StudyTab = 'subjects' | 'exams' | 'certs' | 'jobs';
type DeleteTarget =
  | { kind: 'subject'; id: number; label: string }
  | { kind: 'exam'; id: number; label: string }
  | { kind: 'cert'; id: number; label: string }
  | { kind: 'skill'; id: number; label: string }
  | { kind: 'app'; id: number; label: string };

export default function StudyScreen() {
  const { colors } = useTheme();
  const { t } = useI18n();
  const router = useRouter();

  const subjects = useStudyStore((s) => s.subjects);
  const sessions = useStudyStore((s) => s.sessions);
  const exams = useStudyStore((s) => s.exams);
  const certifications = useStudyStore((s) => s.certifications);
  const skills = useStudyStore((s) => s.skills);
  const applications = useStudyStore((s) => s.applications);

  const addSubject = useStudyStore((s) => s.addSubject);
  const deleteSubject = useStudyStore((s) => s.deleteSubject);
  const logStudySession = useStudyStore((s) => s.logStudySession);
  const addExam = useStudyStore((s) => s.addExam);
  const deleteExam = useStudyStore((s) => s.deleteExam);
  const addCertification = useStudyStore((s) => s.addCertification);
  const linkCertificationDoc = useStudyStore((s) => s.linkCertificationDoc);
  const deleteCertification = useStudyStore((s) => s.deleteCertification);
  const addSkill = useStudyStore((s) => s.addSkill);
  const addSkillHour = useStudyStore((s) => s.addSkillHour);
  const deleteSkill = useStudyStore((s) => s.deleteSkill);
  const addApplication = useStudyStore((s) => s.addApplication);
  const deleteApplication = useStudyStore((s) => s.deleteApplication);
  const cycleApplicationStatus = useStudyStore((s) => s.cycleApplicationStatus);

  const documents = useVaultStore((s) => s.documents);
  const workspaces = useWorkspacesStore((s) => s.workspaces);
  const selectedWorkspaceId = useWorkspacesStore((s) => s.selectedWorkspaceId);

  const [tab, setTab] = useState<StudyTab>('subjects');
  const [subName, setSubName] = useState('');
  const [subTarget, setSubTarget] = useState('25');
  const [examTitle, setExamTitle] = useState('');
  const [examDate, setExamDate] = useState(() => formatLocalDateKey(new Date()));
  const [certTitle, setCertTitle] = useState('');
  const [certIssuer, setCertIssuer] = useState('');
  const [newCertDocId, setNewCertDocId] = useState<number | null>(null);
  const [docPickerMode, setDocPickerMode] = useState<'new' | number | null>(null);
  const [skillName, setSkillName] = useState('');
  const [company, setCompany] = useState('');
  const [role, setRole] = useState('');
  const [banner, setBanner] = useState<{ tone: 'error' | 'success'; text: string } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);

  const todayKey = formatLocalDateKey(new Date());

  const expandedIds = useMemo(
    () => expandWorkspaceIds(selectedWorkspaceId, workspaces),
    [selectedWorkspaceId, workspaces]
  );

  const activeWriteWsId = useMemo(() => {
    if (selectedWorkspaceId !== null) return selectedWorkspaceId;
    return workspaces.find((w) => !w.archived)?.id ?? 1;
  }, [selectedWorkspaceId, workspaces]);

  const scopedSubjects = useMemo(() => {
    if (!expandedIds) return subjects;
    const allowed = new Set(expandedIds);
    return subjects.filter((s) => allowed.has(s.workspaceId));
  }, [expandedIds, subjects]);

  const handleAddSubject = async () => {
    try {
      await addSubject({
        workspaceId: activeWriteWsId,
        name: subName,
        targetHours: Number(subTarget) || 20,
      });
      setSubName('');
      setBanner({ tone: 'success', text: 'Subject added.' });
    } catch (err) {
      setBanner({
        tone: 'error',
        text: err instanceof Error ? err.message : 'Could not add subject.',
      });
    }
  };

  const handleAddExam = async () => {
    try {
      await addExam({ title: examTitle, examDate });
      setExamTitle('');
      setBanner({ tone: 'success', text: 'Exam added.' });
    } catch (err) {
      setBanner({
        tone: 'error',
        text: err instanceof Error ? err.message : 'Could not add exam.',
      });
    }
  };

  const handleAddCert = async () => {
    try {
      await addCertification({
        title: certTitle,
        issuer: certIssuer || 'Institute',
        documentId: newCertDocId,
      });
      setCertTitle('');
      setCertIssuer('');
      setNewCertDocId(null);
      setBanner({ tone: 'success', text: 'Certification saved.' });
    } catch (err) {
      setBanner({
        tone: 'error',
        text: err instanceof Error ? err.message : 'Could not save certification.',
      });
    }
  };

  const handleAddSkill = async () => {
    try {
      await addSkill({ name: skillName });
      setSkillName('');
    } catch (err) {
      setBanner({
        tone: 'error',
        text: err instanceof Error ? err.message : 'Could not add skill.',
      });
    }
  };

  const handleAddApp = async () => {
    try {
      await addApplication({ company, role, appliedOn: todayKey });
      setCompany('');
      setRole('');
      setBanner({ tone: 'success', text: 'Application added.' });
    } catch (err) {
      setBanner({
        tone: 'error',
        text: err instanceof Error ? err.message : 'Could not add application.',
      });
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const tgt = deleteTarget;
    setDeleteTarget(null);
    if (tgt.kind === 'subject') await deleteSubject(tgt.id);
    if (tgt.kind === 'exam') await deleteExam(tgt.id);
    if (tgt.kind === 'cert') await deleteCertification(tgt.id);
    if (tgt.kind === 'skill') await deleteSkill(tgt.id);
    if (tgt.kind === 'app') await deleteApplication(tgt.id);
  };

  const selectedNewDoc =
    newCertDocId !== null ? documents.find((d) => d.id === newCertDocId) : null;

  return (
    <ScreenContainer>
      <AppHeader
        subtitle="Learning & Growth"
        title={t('mod_study_title')}
        backLabel={t('common_back')}
      />

      <InlineBanner
        tone={banner?.tone}
        message={banner?.text ?? null}
        onDismiss={() => setBanner(null)}
      />

      <WorkspaceSwitcher />

      <View style={styles.tabsRow}>
        {(
          [
            { key: 'subjects', label: 'Subjects' },
            { key: 'exams', label: 'Exams' },
            { key: 'certs', label: 'Certs/Skills' },
            { key: 'jobs', label: 'Jobs' },
          ] as const
        ).map((item) => {
          const active = tab === item.key;
          return (
            <Pressable
              key={item.key}
              onPress={() => setTab(item.key)}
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
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {tab === 'subjects' ? (
        <View style={styles.stack}>
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
            <View style={styles.inlineRow}>
              <TextInput
                value={subName}
                onChangeText={setSubName}
                placeholder="Subject (e.g. DSA, OS, Taxation)"
                placeholderTextColor={colors.mute}
                returnKeyType="done"
                onSubmitEditing={() => void handleAddSubject()}
                style={[
                  styles.input,
                  { color: colors.ink, borderColor: colors.line, backgroundColor: colors.bg },
                ]}
              />
              <TextInput
                value={subTarget}
                onChangeText={setSubTarget}
                keyboardType="numeric"
                placeholder="Hrs"
                placeholderTextColor={colors.mute}
                style={[
                  styles.hrsInput,
                  { color: colors.ink, borderColor: colors.line, backgroundColor: colors.bg },
                ]}
              />
              <Pressable
                onPress={() => void handleAddSubject()}
                style={[styles.iconAddBtn, { backgroundColor: colors.accent }]}
              >
                <Plus size={18} color={colors.onAccent} />
              </Pressable>
            </View>
          </View>

          {scopedSubjects.length === 0 ? (
            <EmptyState
              icon={<BookOpen size={26} color={colors.accent} />}
              title="No subjects yet"
              description="Add a subject above with your target hours and log 30m or 60m study sessions."
            />
          ) : (
            scopedSubjects.map((sub) => {
              const p = computeSubjectHoursProgress(sub, sessions);
              return (
                <View
                  key={sub.id}
                  style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}
                >
                  <View style={styles.rowBetween}>
                    <View style={[styles.rowGap, styles.flexOne]}>
                      <BookOpen size={16} color={colors.accent} />
                      <Text style={[styles.bodyStrong, { color: colors.ink }]} numberOfLines={1}>
                        {sub.name}
                      </Text>
                    </View>
                    <Text style={[styles.captionStrong, { color: colors.accent }]}>
                      {p.loggedHours}/{p.targetHours}h ({p.percent}%)
                    </Text>
                    <Pressable
                      onPress={() =>
                        setDeleteTarget({ kind: 'subject', id: sub.id, label: sub.name })
                      }
                      hitSlop={8}
                    >
                      <Trash2 size={15} color={colors.bad} />
                    </Pressable>
                  </View>
                  <View style={[styles.barTrack, { backgroundColor: colors.line }]}>
                    <View
                      style={[
                        styles.barFill,
                        { width: `${p.percent}%`, backgroundColor: colors.accent },
                      ]}
                    />
                  </View>
                  <View style={styles.rowGap}>
                    {[30, 60].map((mins) => (
                      <Pressable
                        key={mins}
                        onPress={() =>
                          void logStudySession({
                            subjectId: sub.id,
                            durationMinutes: mins,
                            date: todayKey,
                          })
                        }
                        style={[styles.logBtn, { backgroundColor: colors.accentTint }]}
                      >
                        <Text style={[styles.captionStrong, { color: colors.accent }]}>
                          +{mins}m Study
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
              );
            })
          )}
        </View>
      ) : null}

      {tab === 'exams' ? (
        <View style={styles.stack}>
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
            <TextInput
              value={examTitle}
              onChangeText={setExamTitle}
              placeholder="Exam name (e.g. Semester Final, GATE)"
              placeholderTextColor={colors.mute}
              style={[
                styles.input,
                { color: colors.ink, borderColor: colors.line, backgroundColor: colors.bg },
              ]}
            />
            <View style={styles.inlineRow}>
              <TextInput
                value={examDate}
                onChangeText={setExamDate}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={colors.mute}
                style={[
                  styles.input,
                  { color: colors.ink, borderColor: colors.line, backgroundColor: colors.bg },
                ]}
              />
              <Pressable
                onPress={() => void handleAddExam()}
                style={[styles.saveChip, { backgroundColor: colors.accent }]}
              >
                <Text style={[styles.captionStrong, { color: colors.onAccent }]}>Add Exam</Text>
              </Pressable>
            </View>
          </View>

          {exams.length === 0 ? (
            <EmptyState
              icon={<GraduationCap size={26} color={colors.sun} />}
              title="No upcoming exams"
              description="Add your exam dates above to stay ahead of preparation timelines."
            />
          ) : (
            exams.map((ex) => (
              <View
                key={ex.id}
                style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}
              >
                <View style={styles.rowBetween}>
                  <View style={[styles.rowGap, styles.flexOne]}>
                    <GraduationCap size={16} color={colors.sun} />
                    <Text style={[styles.bodyStrong, { color: colors.ink }]} numberOfLines={1}>
                      {ex.title}
                    </Text>
                  </View>
                  <Text style={[styles.captionStrong, { color: colors.sun }]}>{ex.examDate}</Text>
                  <Pressable
                    onPress={() => setDeleteTarget({ kind: 'exam', id: ex.id, label: ex.title })}
                    hitSlop={8}
                  >
                    <Trash2 size={15} color={colors.bad} />
                  </Pressable>
                </View>
              </View>
            ))
          )}
        </View>
      ) : null}

      {tab === 'certs' ? (
        <View style={styles.stack}>
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
            <Text style={[styles.bodyStrong, { color: colors.ink }]}>Add Certification</Text>
            <TextInput
              value={certTitle}
              onChangeText={setCertTitle}
              placeholder="Certificate title"
              placeholderTextColor={colors.mute}
              style={[
                styles.input,
                { color: colors.ink, borderColor: colors.line, backgroundColor: colors.bg },
              ]}
            />
            <TextInput
              value={certIssuer}
              onChangeText={setCertIssuer}
              placeholder="Issuer (AWS, Coursera...)"
              placeholderTextColor={colors.mute}
              style={[
                styles.input,
                { color: colors.ink, borderColor: colors.line, backgroundColor: colors.bg },
              ]}
            />
            <View style={styles.inlineRow}>
              <Pressable
                onPress={() => setDocPickerMode('new')}
                style={[
                  styles.docPickerBtn,
                  { borderColor: colors.line, backgroundColor: colors.bg },
                ]}
              >
                <Link2 size={14} color={colors.accent} />
                <Text style={[styles.captionStrong, { color: colors.ink }]} numberOfLines={1}>
                  {selectedNewDoc ? selectedNewDoc.title : 'Link Vault Doc (optional)'}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => void handleAddCert()}
                style={[styles.saveChip, { backgroundColor: colors.accent }]}
              >
                <Text style={[styles.captionStrong, { color: colors.onAccent }]}>
                  {t('common_save')}
                </Text>
              </Pressable>
            </View>
          </View>

          {certifications.length === 0 ? (
            <EmptyState
              icon={<Award size={26} color={colors.ok} />}
              title="No certifications added"
              description="Save certificates and optionally link the original PDF/image from your encrypted Vault."
            />
          ) : (
            certifications.map((c) => {
              const linked =
                c.documentId !== null ? documents.find((d) => d.id === c.documentId) : null;
              return (
                <View
                  key={c.id}
                  style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}
                >
                  <View style={styles.rowBetween}>
                    <View style={[styles.rowGap, styles.flexOne]}>
                      <Award size={16} color={colors.ok} />
                      <View style={styles.flexOne}>
                        <Text style={[styles.bodyStrong, { color: colors.ink }]} numberOfLines={1}>
                          {c.title}
                        </Text>
                        <Text style={[styles.caption, { color: colors.mute }]}>{c.issuer}</Text>
                      </View>
                    </View>
                    <Pressable
                      onPress={() => setDocPickerMode(c.id)}
                      style={[styles.smallOutlineBtn, { borderColor: colors.line }]}
                    >
                      <FileText size={13} color={colors.accent} />
                      <Text style={[styles.captionStrong, { color: colors.accent }]}>
                        {linked ? 'Linked' : 'Link'}
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => setDeleteTarget({ kind: 'cert', id: c.id, label: c.title })}
                      hitSlop={8}
                    >
                      <Trash2 size={15} color={colors.bad} />
                    </Pressable>
                  </View>
                  {linked ? (
                    <Text style={[styles.caption, { color: colors.ok }]}>
                      Vault Doc: {linked.title}
                    </Text>
                  ) : null}
                </View>
              );
            })
          )}

          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
            <Text style={[styles.bodyStrong, { color: colors.ink }]}>Skills Matrix</Text>
            <View style={styles.inlineRow}>
              <TextInput
                value={skillName}
                onChangeText={setSkillName}
                placeholder="Skill (TypeScript, SQL...)"
                placeholderTextColor={colors.mute}
                style={[
                  styles.input,
                  { color: colors.ink, borderColor: colors.line, backgroundColor: colors.bg },
                ]}
              />
              <Pressable
                onPress={() => void handleAddSkill()}
                style={[styles.iconAddBtn, { backgroundColor: colors.accent }]}
              >
                <Plus size={18} color={colors.onAccent} />
              </Pressable>
            </View>
            {skills.length === 0 ? (
              <Text style={[styles.caption, { color: colors.mute }]}>
                Add skills above to track practice hours.
              </Text>
            ) : (
              skills.map((sk) => (
                <View key={sk.id} style={styles.rowBetween}>
                  <Text style={[styles.body, { color: colors.ink, flex: 1 }]}>
                    {sk.name} ({sk.hoursLogged}h)
                  </Text>
                  <Pressable
                    onPress={() => void addSkillHour(sk.id)}
                    style={[styles.logBtn, { backgroundColor: colors.accentTint }]}
                  >
                    <Text style={[styles.captionStrong, { color: colors.accent }]}>+1h</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => setDeleteTarget({ kind: 'skill', id: sk.id, label: sk.name })}
                    hitSlop={8}
                  >
                    <Trash2 size={14} color={colors.mute} />
                  </Pressable>
                </View>
              ))
            )}
          </View>
        </View>
      ) : null}

      {tab === 'jobs' ? (
        <View style={styles.stack}>
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
            <TextInput
              value={company}
              onChangeText={setCompany}
              placeholder="Company name"
              placeholderTextColor={colors.mute}
              style={[
                styles.input,
                { color: colors.ink, borderColor: colors.line, backgroundColor: colors.bg },
              ]}
            />
            <View style={styles.inlineRow}>
              <TextInput
                value={role}
                onChangeText={setRole}
                placeholder="Role (e.g. React Native Dev)"
                placeholderTextColor={colors.mute}
                style={[
                  styles.input,
                  { color: colors.ink, borderColor: colors.line, backgroundColor: colors.bg },
                ]}
              />
              <Pressable
                onPress={() => void handleAddApp()}
                style={[styles.saveChip, { backgroundColor: colors.accent }]}
              >
                <Text style={[styles.captionStrong, { color: colors.onAccent }]}>Track</Text>
              </Pressable>
            </View>
          </View>

          {applications.length === 0 ? (
            <EmptyState
              icon={<Briefcase size={26} color={colors.accent} />}
              title="No job applications tracked"
              description="Add a company and role above to track Applied, Interview, Offer, and Rejected stages."
            />
          ) : (
            applications.map((app) => (
              <Pressable
                key={app.id}
                onPress={() => void cycleApplicationStatus(app.id)}
                style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}
              >
                <View style={styles.rowBetween}>
                  <View style={[styles.rowGap, styles.flexOne]}>
                    <Briefcase size={16} color={colors.accent} />
                    <View style={styles.flexOne}>
                      <Text style={[styles.bodyStrong, { color: colors.ink }]} numberOfLines={1}>
                        {app.company} · {app.role}
                      </Text>
                      <Text style={[styles.caption, { color: colors.mute }]}>
                        Applied: {app.appliedOn} · Tap to update stage
                      </Text>
                    </View>
                  </View>
                  <Text
                    style={[
                      styles.captionStrong,
                      {
                        color:
                          app.status === 'offer'
                            ? colors.ok
                            : app.status === 'rejected'
                              ? colors.bad
                              : colors.accent,
                      },
                    ]}
                  >
                    {app.status.toUpperCase()}
                  </Text>
                  <Pressable
                    onPress={() =>
                      setDeleteTarget({
                        kind: 'app',
                        id: app.id,
                        label: `${app.company} (${app.role})`,
                      })
                    }
                    hitSlop={8}
                  >
                    <Trash2 size={15} color={colors.bad} />
                  </Pressable>
                </View>
              </Pressable>
            ))
          )}
        </View>
      ) : null}

      <FormSheet
        visible={docPickerMode !== null}
        title="Pick Vault Document"
        onClose={() => setDocPickerMode(null)}
        cancelLabel={t('common_close')}
      >
        <Pressable
          onPress={() => {
            if (docPickerMode === 'new') {
              setNewCertDocId(null);
            } else if (typeof docPickerMode === 'number') {
              void linkCertificationDoc(docPickerMode, null);
            }
            setDocPickerMode(null);
          }}
          style={[styles.docOption, { borderColor: colors.line, backgroundColor: colors.bg }]}
        >
          <Text style={[styles.bodyStrong, { color: colors.mute }]}>No Linked Document</Text>
        </Pressable>

        {documents.length === 0 ? (
          <EmptyState
            icon={<Shield size={24} color={colors.accent} />}
            title="Vault is empty"
            description="Upload your certificate in Document Vault first, then link it here."
            ctaLabel="Open Vault"
            onCtaPress={() => {
              setDocPickerMode(null);
              router.push('/vault');
            }}
          />
        ) : (
          documents.map((d) => (
            <Pressable
              key={d.id}
              onPress={() => {
                if (docPickerMode === 'new') {
                  setNewCertDocId(d.id);
                } else if (typeof docPickerMode === 'number') {
                  void linkCertificationDoc(docPickerMode, d.id);
                }
                setDocPickerMode(null);
              }}
              style={[styles.docOption, { borderColor: colors.line, backgroundColor: colors.bg }]}
            >
              <Text style={[styles.bodyStrong, { color: colors.ink }]}>{d.title}</Text>
              <Text style={[styles.caption, { color: colors.mute }]}>
                {d.docType}
                {d.expiryDate ? ` · Exp ${d.expiryDate}` : ''}
              </Text>
            </Pressable>
          ))
        )}
      </FormSheet>

      <ConfirmSheet
        visible={deleteTarget !== null}
        title={t('common_delete_title')}
        message={
          deleteTarget ? `Remove "${deleteTarget.label}" permanently?` : t('common_delete_body')
        }
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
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
    padding: spacing.lg,
    gap: spacing.sm,
  },
  body: { ...typography.body },
  bodyStrong: { ...typography.bodyStrong },
  caption: { ...typography.caption },
  captionStrong: { ...typography.caption, fontWeight: '600' },
  inlineRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  input: {
    flex: 1,
    minHeight: 42,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    ...typography.body,
  },
  hrsInput: {
    width: 60,
    minHeight: 42,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    textAlign: 'center',
    ...typography.body,
  },
  iconAddBtn: {
    width: 42,
    height: 42,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveChip: {
    minHeight: 42,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  docPickerBtn: {
    flex: 1,
    minHeight: 42,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  smallOutlineBtn: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  rowGap: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  barTrack: { height: 7, borderRadius: 99, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 99 },
  logBtn: {
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
  },
  docOption: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.sm,
    padding: spacing.md,
    gap: 2,
  },
});
