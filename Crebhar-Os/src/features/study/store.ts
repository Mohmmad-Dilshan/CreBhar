import { create } from 'zustand';

import {
  createApplicationRecord,
  createCertificationRecord,
  createExamRecord,
  createSkillRecord,
  createStudySessionRecord,
  createSubjectRecord,
  incrementSkillHoursRecord,
  listAllStudyData,
  updateApplicationStatusRecord,
} from './repository';
import type {
  ApplicationItem,
  ApplicationStatus,
  CertificationItem,
  ExamItem,
  SkillItem,
  StudySessionItem,
  SubjectItem,
} from './types';

interface StudyState {
  subjects: SubjectItem[];
  sessions: StudySessionItem[];
  exams: ExamItem[];
  certifications: CertificationItem[];
  skills: SkillItem[];
  applications: ApplicationItem[];
  hydrated: boolean;

  hydrate: () => Promise<void>;
  addSubject: (input: {
    workspaceId: number;
    name: string;
    code?: string | null;
    targetHours?: number;
  }) => Promise<SubjectItem>;
  logStudySession: (input: {
    subjectId: number;
    durationMinutes: number;
    date: string;
    topic?: string | null;
  }) => Promise<StudySessionItem>;
  addExam: (input: {
    subjectId?: number | null;
    title: string;
    examDate: string;
    syllabusNotes?: string | null;
  }) => Promise<ExamItem>;
  addCertification: (input: {
    title: string;
    issuer: string;
    issuedOn?: string | null;
    expiryDate?: string | null;
    documentId?: number | null;
  }) => Promise<CertificationItem>;
  addSkill: (input: { name: string; level?: string }) => Promise<SkillItem>;
  addSkillHour: (skillId: number) => Promise<void>;
  addApplication: (input: {
    company: string;
    role: string;
    appliedOn: string;
    notes?: string | null;
  }) => Promise<ApplicationItem>;
  cycleApplicationStatus: (id: number) => Promise<void>;
}

const APP_ORDER: ApplicationStatus[] = ['applied', 'interview', 'offer', 'rejected'];

export const useStudyStore = create<StudyState>((set, get) => ({
  subjects: [],
  sessions: [],
  exams: [],
  certifications: [],
  skills: [],
  applications: [],
  hydrated: false,

  hydrate: async () => {
    const data = await listAllStudyData();
    set({ ...data, hydrated: true });
  },

  addSubject: async (input) => {
    const created = await createSubjectRecord(input);
    set((s) => ({ subjects: [...s.subjects, created] }));
    return created;
  },

  logStudySession: async (input) => {
    const created = await createStudySessionRecord(input);
    set((s) => ({ sessions: [created, ...s.sessions] }));
    return created;
  },

  addExam: async (input) => {
    const created = await createExamRecord(input);
    set((s) => ({
      exams: [...s.exams, created].sort((a, b) => a.examDate.localeCompare(b.examDate)),
    }));
    return created;
  },

  addCertification: async (input) => {
    const created = await createCertificationRecord(input);
    set((s) => ({ certifications: [created, ...s.certifications] }));
    return created;
  },

  addSkill: async (input) => {
    const created = await createSkillRecord(input);
    set((s) => ({ skills: [...s.skills, created] }));
    return created;
  },

  addSkillHour: async (skillId) => {
    const target = get().skills.find((sk) => sk.id === skillId);
    if (!target) return;
    const upd = await incrementSkillHoursRecord(skillId, target.hoursLogged + 1);
    if (upd) {
      set((s) => ({ skills: s.skills.map((sk) => (sk.id === skillId ? upd : sk)) }));
    }
  },

  addApplication: async (input) => {
    const created = await createApplicationRecord(input);
    set((s) => ({ applications: [created, ...s.applications] }));
    return created;
  },

  cycleApplicationStatus: async (id) => {
    const existing = get().applications.find((a) => a.id === id);
    if (!existing) return;
    const next = APP_ORDER[(APP_ORDER.indexOf(existing.status) + 1) % APP_ORDER.length]!;
    const upd = await updateApplicationStatusRecord(id, next);
    if (upd) {
      set((s) => ({ applications: s.applications.map((a) => (a.id === id ? upd : a)) }));
    }
  },
}));
