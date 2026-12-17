import { useRouter } from 'expo-router';
import { ArrowLeft, Award, BookOpen, Briefcase, GraduationCap, Plus } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { ScreenContainer } from '@/components/ScreenContainer';
import { WorkspaceSwitcher } from '@/components/WorkspaceSwitcher';
import { radius, spacing, typography, useTheme } from '@/core/theme';
import { formatLocalDateKey } from '@/core/utils/date';
import { computeSubjectHoursProgress, useStudyStore } from '@/features/study';
import { useVaultStore } from '@/features/vault';
import { expandWorkspaceIds, useWorkspacesStore } from '@/features/workspaces';

type StudyTab = 'subjects' | 'exams' | 'certs' | 'jobs';

export default function StudyScreen() {
  const { colors } = useTheme();
  const router = useRouter();

  const subjects = useStudyStore((s) => s.subjects);
  const sessions = useStudyStore((s) => s.sessions);
  const exams = useStudyStore((s) => s.exams);
  const certifications = useStudyStore((s) => s.certifications);
  const skills = useStudyStore((s) => s.skills);
  const applications = useStudyStore((s) => s.applications);

  const addSubject = useStudyStore((s) => s.addSubject);
  const logStudySession = useStudyStore((s) => s.logStudySession);
  const addExam = useStudyStore((s) => s.addExam);
  const addCertification = useStudyStore((s) => s.addCertification);
  const addSkill = useStudyStore((s) => s.addSkill);
  const addSkillHour = useStudyStore((s) => s.addSkillHour);
  const addApplication = useStudyStore((s) => s.addApplication);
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
  const [skillName, setSkillName] = useState('');
  const [company, setCompany] = useState('');
  const [role, setRole] = useState('');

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
    } catch (err) {
      Alert.alert('Subject', err instanceof Error ? err.message : 'Save nahi ho paya');
    }
  };

  const handleAddExam = async () => {
    try {
      await addExam({ title: examTitle, examDate });
      setExamTitle('');
    } catch (err) {
      Alert.alert('Exam', err instanceof Error ? err.message : 'Save nahi ho paya');
    }
  };

  const handleAddCert = async () => {
    try {
      const linkedDoc = documents.find((d) =>
        d.title.toLowerCase().includes(certTitle.trim().toLowerCase())
      );
      await addCertification({
        title: certTitle,
        issuer: certIssuer || 'Institute',
        documentId: linkedDoc?.id ?? null,
      });
      setCertTitle('');
      setCertIssuer('');
    } catch (err) {
      Alert.alert('Certification', err instanceof Error ? err.message : 'Save nahi ho paya');
    }
  };

  const handleAddSkill = async () => {
    try {
      await addSkill({ name: skillName });
      setSkillName('');
    } catch (err) {
      Alert.alert('Skill', err instanceof Error ? err.message : 'Save nahi ho paya');
    }
  };

  const handleAddApp = async () => {
    try {
      await addApplication({ company, role, appliedOn: todayKey });
      setCompany('');
      setRole('');
    } catch (err) {
      Alert.alert('Application', err instanceof Error ? err.message : 'Save nahi ho paya');
    }
  };

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} accessibilityLabel="Back">
          <ArrowLeft size={20} color={colors.ink} />
        </Pressable>
        <View style={styles.flexOne}>
          <Text style={[styles.eyebrow, { color: colors.mute }]}>Learning &amp; Growth</Text>
          <Text style={[styles.title, { color: colors.ink }]}>Study &amp; Career</Text>
        </View>
      </View>

      <WorkspaceSwitcher />

      {/* Sub Tabs */}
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
                style={[styles.input, { color: colors.ink, borderColor: colors.line }]}
              />
              <TextInput
                value={subTarget}
                onChangeText={setSubTarget}
                keyboardType="numeric"
                placeholder="Hrs"
                placeholderTextColor={colors.mute}
                style={[styles.hrsInput, { color: colors.ink, borderColor: colors.line }]}
              />
              <Pressable
                onPress={() => void handleAddSubject()}
                style={[styles.iconAddBtn, { backgroundColor: colors.accent }]}
              >
                <Plus size={18} color={colors.onAccent} />
              </Pressable>
            </View>
          </View>

          {scopedSubjects.map((sub) => {
            const p = computeSubjectHoursProgress(sub, sessions);
            return (
              <View
                key={sub.id}
                style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}
              >
                <View style={styles.rowBetween}>
                  <View style={styles.rowGap}>
                    <BookOpen size={16} color={colors.accent} />
                    <Text style={[styles.bodyStrong, { color: colors.ink }]}>{sub.name}</Text>
                  </View>
                  <Text style={[styles.captionStrong, { color: colors.accent }]}>
                    {p.loggedHours}/{p.targetHours}h ({p.percent}%)
                  </Text>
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
          })}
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
              style={[styles.input, { color: colors.ink, borderColor: colors.line }]}
            />
            <View style={styles.inlineRow}>
              <TextInput
                value={examDate}
                onChangeText={setExamDate}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={colors.mute}
                style={[styles.input, { color: colors.ink, borderColor: colors.line }]}
              />
              <Pressable
                onPress={() => void handleAddExam()}
                style={[styles.saveChip, { backgroundColor: colors.accent }]}
              >
                <Text style={[styles.captionStrong, { color: colors.onAccent }]}>Add Exam</Text>
              </Pressable>
            </View>
          </View>
          {exams.map((ex) => (
            <View
              key={ex.id}
              style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}
            >
              <View style={styles.rowBetween}>
                <View style={styles.rowGap}>
                  <GraduationCap size={16} color={colors.sun} />
                  <Text style={[styles.bodyStrong, { color: colors.ink }]}>{ex.title}</Text>
                </View>
                <Text style={[styles.captionStrong, { color: colors.sun }]}>{ex.examDate}</Text>
              </View>
            </View>
          ))}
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
              style={[styles.input, { color: colors.ink, borderColor: colors.line }]}
            />
            <View style={styles.inlineRow}>
              <TextInput
                value={certIssuer}
                onChangeText={setCertIssuer}
                placeholder="Issuer (AWS, Coursera...)"
                placeholderTextColor={colors.mute}
                style={[styles.input, { color: colors.ink, borderColor: colors.line }]}
              />
              <Pressable
                onPress={() => void handleAddCert()}
                style={[styles.saveChip, { backgroundColor: colors.accent }]}
              >
                <Text style={[styles.captionStrong, { color: colors.onAccent }]}>Save</Text>
              </Pressable>
            </View>
          </View>

          {certifications.map((c) => (
            <View
              key={c.id}
              style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}
            >
              <View style={styles.rowBetween}>
                <View style={styles.rowGap}>
                  <Award size={16} color={colors.ok} />
                  <Text style={[styles.bodyStrong, { color: colors.ink }]}>{c.title}</Text>
                </View>
                <Text style={[styles.caption, { color: colors.mute }]}>{c.issuer}</Text>
              </View>
            </View>
          ))}

          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
            <Text style={[styles.bodyStrong, { color: colors.ink }]}>Skills Matrix</Text>
            <View style={styles.inlineRow}>
              <TextInput
                value={skillName}
                onChangeText={setSkillName}
                placeholder="Skill (TypeScript, SQL...)"
                placeholderTextColor={colors.mute}
                style={[styles.input, { color: colors.ink, borderColor: colors.line }]}
              />
              <Pressable
                onPress={() => void handleAddSkill()}
                style={[styles.iconAddBtn, { backgroundColor: colors.accent }]}
              >
                <Plus size={18} color={colors.onAccent} />
              </Pressable>
            </View>
            {skills.map((sk) => (
              <View key={sk.id} style={styles.rowBetween}>
                <Text style={[styles.body, { color: colors.ink }]}>
                  {sk.name} ({sk.hoursLogged}h)
                </Text>
                <Pressable
                  onPress={() => void addSkillHour(sk.id)}
                  style={[styles.logBtn, { backgroundColor: colors.accentTint }]}
                >
                  <Text style={[styles.captionStrong, { color: colors.accent }]}>+1h</Text>
                </Pressable>
              </View>
            ))}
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
              style={[styles.input, { color: colors.ink, borderColor: colors.line }]}
            />
            <View style={styles.inlineRow}>
              <TextInput
                value={role}
                onChangeText={setRole}
                placeholder="Role (e.g. React Native Dev)"
                placeholderTextColor={colors.mute}
                style={[styles.input, { color: colors.ink, borderColor: colors.line }]}
              />
              <Pressable
                onPress={() => void handleAddApp()}
                style={[styles.saveChip, { backgroundColor: colors.accent }]}
              >
                <Text style={[styles.captionStrong, { color: colors.onAccent }]}>Track</Text>
              </Pressable>
            </View>
          </View>

          {applications.map((app) => (
            <Pressable
              key={app.id}
              onPress={() => void cycleApplicationStatus(app.id)}
              style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}
            >
              <View style={styles.rowBetween}>
                <View style={styles.rowGap}>
                  <Briefcase size={16} color={colors.accent} />
                  <View>
                    <Text style={[styles.bodyStrong, { color: colors.ink }]}>
                      {app.company} · {app.role}
                    </Text>
                    <Text style={[styles.caption, { color: colors.mute }]}>
                      Applied: {app.appliedOn} (tap to cycle status)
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
              </View>
            </Pressable>
          ))}
        </View>
      ) : null}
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
  stack: { gap: spacing.md, marginBottom: spacing.xl },
  card: {
    borderRadius: radius.card,
    borderWidth: 1,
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
    minHeight: 40,
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    ...typography.body,
  },
  hrsInput: {
    width: 60,
    minHeight: 40,
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    textAlign: 'center',
    ...typography.body,
  },
  iconAddBtn: {
    width: 40,
    height: 40,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveChip: {
    minHeight: 40,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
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
  barTrack: { height: 7, borderRadius: 99, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 99 },
  logBtn: {
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
  },
});
