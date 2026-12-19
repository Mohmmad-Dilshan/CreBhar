import { asc, desc, eq } from 'drizzle-orm';

import {
  applications,
  certifications,
  exams,
  getDb,
  skills,
  studySessions,
  subjects,
  type ApplicationRowRecord,
  type CertificationRowRecord,
  type CrebharDatabase,
  type ExamRowRecord,
  type SkillRowRecord,
  type StudySessionRowRecord,
  type SubjectRowRecord,
} from '@/core/db';

import type {
  ApplicationItem,
  ApplicationStatus,
  CertificationItem,
  ExamItem,
  SkillItem,
  StudySessionItem,
  SubjectItem,
} from './types';

function toAppStatus(raw: string): ApplicationStatus {
  if (raw === 'interview' || raw === 'offer' || raw === 'rejected') return raw;
  return 'applied';
}

const mapSubject = (r: SubjectRowRecord): SubjectItem => ({
  id: r.id,
  workspaceId: r.workspaceId,
  name: r.name,
  code: r.code ?? null,
  targetHours: r.targetHours,
  color: r.color,
  archived: Boolean(r.archived),
});

const mapStudySession = (r: StudySessionRowRecord): StudySessionItem => ({
  id: r.id,
  subjectId: r.subjectId,
  durationMinutes: r.durationMinutes,
  date: r.date,
  topic: r.topic ?? null,
  createdAt: r.createdAt,
});

const mapExam = (r: ExamRowRecord): ExamItem => ({
  id: r.id,
  subjectId: r.subjectId ?? null,
  title: r.title,
  examDate: r.examDate,
  syllabusNotes: r.syllabusNotes ?? null,
  scoreObtained: r.scoreObtained ?? null,
  maxScore: r.maxScore ?? null,
});

const mapCert = (r: CertificationRowRecord): CertificationItem => ({
  id: r.id,
  title: r.title,
  issuer: r.issuer,
  issuedOn: r.issuedOn ?? null,
  expiryDate: r.expiryDate ?? null,
  documentId: r.documentId ?? null,
});

const mapSkill = (r: SkillRowRecord): SkillItem => ({
  id: r.id,
  name: r.name,
  level: r.level,
  hoursLogged: r.hoursLogged,
});

const mapApp = (r: ApplicationRowRecord): ApplicationItem => ({
  id: r.id,
  company: r.company,
  role: r.role,
  status: toAppStatus(r.status),
  appliedOn: r.appliedOn,
  nextFollowUp: r.nextFollowUp ?? null,
  notes: r.notes ?? null,
});

export async function listAllStudyData(database?: CrebharDatabase): Promise<{
  subjects: SubjectItem[];
  sessions: StudySessionItem[];
  exams: ExamItem[];
  certifications: CertificationItem[];
  skills: SkillItem[];
  applications: ApplicationItem[];
}> {
  const db = database ?? (await getDb());
  const [subRows, sesRows, examRows, certRows, skillRows, appRows] = await Promise.all([
    db.select().from(subjects).orderBy(asc(subjects.id)),
    db.select().from(studySessions).orderBy(desc(studySessions.date), desc(studySessions.id)),
    db.select().from(exams).orderBy(asc(exams.examDate)),
    db.select().from(certifications).orderBy(desc(certifications.id)),
    db.select().from(skills).orderBy(desc(skills.hoursLogged), asc(skills.id)),
    db.select().from(applications).orderBy(desc(applications.appliedOn), desc(applications.id)),
  ]);
  return {
    subjects: subRows.map(mapSubject),
    sessions: sesRows.map(mapStudySession),
    exams: examRows.map(mapExam),
    certifications: certRows.map(mapCert),
    skills: skillRows.map(mapSkill),
    applications: appRows.map(mapApp),
  };
}

export async function createSubjectRecord(
  input: { workspaceId: number; name: string; code?: string | null; targetHours?: number },
  database?: CrebharDatabase
): Promise<SubjectItem> {
  const name = input.name.trim();
  if (!name) throw new Error('Subject naam likho');
  const db = database ?? (await getDb());
  const ins = await db
    .insert(subjects)
    .values({
      workspaceId: input.workspaceId,
      name,
      code: input.code?.trim() || null,
      targetHours: Math.max(1, Math.trunc(input.targetHours ?? 20)),
      color: '#2563EB',
      archived: false,
    })
    .returning();
  if (!ins[0]) throw new Error('Subject save nahi ho paya');
  return mapSubject(ins[0]);
}

export async function createStudySessionRecord(
  input: { subjectId: number; durationMinutes: number; date: string; topic?: string | null },
  database?: CrebharDatabase
): Promise<StudySessionItem> {
  const db = database ?? (await getDb());
  const ins = await db
    .insert(studySessions)
    .values({
      subjectId: input.subjectId,
      durationMinutes: Math.max(1, Math.trunc(input.durationMinutes)),
      date: input.date,
      topic: input.topic?.trim() || null,
      createdAt: new Date().toISOString(),
    })
    .returning();
  if (!ins[0]) throw new Error('Study log save nahi ho paya');
  return mapStudySession(ins[0]);
}

export async function createExamRecord(
  input: {
    subjectId?: number | null;
    title: string;
    examDate: string;
    syllabusNotes?: string | null;
  },
  database?: CrebharDatabase
): Promise<ExamItem> {
  const title = input.title.trim();
  if (!title) throw new Error('Exam naam likho');
  const db = database ?? (await getDb());
  const ins = await db
    .insert(exams)
    .values({
      subjectId: input.subjectId ?? null,
      title,
      examDate: input.examDate.trim(),
      syllabusNotes: input.syllabusNotes?.trim() || null,
      scoreObtained: null,
      maxScore: null,
    })
    .returning();
  if (!ins[0]) throw new Error('Exam save nahi ho paya');
  return mapExam(ins[0]);
}

export async function createCertificationRecord(
  input: {
    title: string;
    issuer: string;
    issuedOn?: string | null;
    expiryDate?: string | null;
    documentId?: number | null;
  },
  database?: CrebharDatabase
): Promise<CertificationItem> {
  const title = input.title.trim();
  if (!title) throw new Error('Certificate title likho');
  const db = database ?? (await getDb());
  const ins = await db
    .insert(certifications)
    .values({
      title,
      issuer: input.issuer.trim() || 'Self',
      issuedOn: input.issuedOn?.trim() || null,
      expiryDate: input.expiryDate?.trim() || null,
      documentId: input.documentId ?? null,
    })
    .returning();
  if (!ins[0]) throw new Error('Certificate save nahi ho paya');
  return mapCert(ins[0]);
}

export async function createSkillRecord(
  input: { name: string; level?: string; hoursLogged?: number },
  database?: CrebharDatabase
): Promise<SkillItem> {
  const name = input.name.trim();
  if (!name) throw new Error('Skill naam likho');
  const db = database ?? (await getDb());
  const ins = await db
    .insert(skills)
    .values({
      name,
      level: input.level?.trim() || 'intermediate',
      hoursLogged: Math.max(0, Math.trunc(input.hoursLogged ?? 0)),
    })
    .returning();
  if (!ins[0]) throw new Error('Skill save nahi ho paya');
  return mapSkill(ins[0]);
}

export async function incrementSkillHoursRecord(
  skillId: number,
  nextHours: number,
  database?: CrebharDatabase
): Promise<SkillItem | null> {
  const db = database ?? (await getDb());
  const upd = await db
    .update(skills)
    .set({ hoursLogged: Math.max(0, Math.trunc(nextHours)) })
    .where(eq(skills.id, skillId))
    .returning();
  return upd[0] ? mapSkill(upd[0]) : null;
}

export async function createApplicationRecord(
  input: { company: string; role: string; appliedOn: string; notes?: string | null },
  database?: CrebharDatabase
): Promise<ApplicationItem> {
  const company = input.company.trim();
  const role = input.role.trim();
  if (!company || !role) throw new Error('Company aur Role dono likho');
  const db = database ?? (await getDb());
  const ins = await db
    .insert(applications)
    .values({
      company,
      role,
      status: 'applied',
      appliedOn: input.appliedOn.trim(),
      nextFollowUp: null,
      notes: input.notes?.trim() || null,
    })
    .returning();
  if (!ins[0]) throw new Error('Application save nahi ho payi');
  return mapApp(ins[0]);
}

export async function deleteSubjectRecord(
  id: number,
  database?: CrebharDatabase
): Promise<boolean> {
  const db = database ?? (await getDb());
  await db.delete(studySessions).where(eq(studySessions.subjectId, id));
  const del = await db.delete(subjects).where(eq(subjects.id, id)).returning({ id: subjects.id });
  return del.length > 0;
}

export async function deleteExamRecord(id: number, database?: CrebharDatabase): Promise<boolean> {
  const db = database ?? (await getDb());
  const del = await db.delete(exams).where(eq(exams.id, id)).returning({ id: exams.id });
  return del.length > 0;
}

export async function updateCertificationDocRecord(
  id: number,
  documentId: number | null,
  database?: CrebharDatabase
): Promise<CertificationItem | null> {
  const db = database ?? (await getDb());
  const upd = await db
    .update(certifications)
    .set({ documentId })
    .where(eq(certifications.id, id))
    .returning();
  return upd[0] ? mapCert(upd[0]) : null;
}

export async function deleteCertificationRecord(
  id: number,
  database?: CrebharDatabase
): Promise<boolean> {
  const db = database ?? (await getDb());
  const del = await db
    .delete(certifications)
    .where(eq(certifications.id, id))
    .returning({ id: certifications.id });
  return del.length > 0;
}

export async function deleteSkillRecord(id: number, database?: CrebharDatabase): Promise<boolean> {
  const db = database ?? (await getDb());
  const del = await db.delete(skills).where(eq(skills.id, id)).returning({ id: skills.id });
  return del.length > 0;
}

export async function deleteApplicationRecord(
  id: number,
  database?: CrebharDatabase
): Promise<boolean> {
  const db = database ?? (await getDb());
  const del = await db
    .delete(applications)
    .where(eq(applications.id, id))
    .returning({ id: applications.id });
  return del.length > 0;
}

export async function updateApplicationStatusRecord(
  id: number,
  status: ApplicationStatus,
  database?: CrebharDatabase
): Promise<ApplicationItem | null> {
  const db = database ?? (await getDb());
  const upd = await db
    .update(applications)
    .set({ status })
    .where(eq(applications.id, id))
    .returning();
  return upd[0] ? mapApp(upd[0]) : null;
}
