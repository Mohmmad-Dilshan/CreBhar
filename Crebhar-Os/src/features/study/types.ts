export type ApplicationStatus = 'applied' | 'interview' | 'offer' | 'rejected';

export interface SubjectItem {
  id: number;
  workspaceId: number;
  name: string;
  code: string | null;
  targetHours: number;
  color: string;
  archived: boolean;
}

export interface StudySessionItem {
  id: number;
  subjectId: number;
  durationMinutes: number;
  date: string; // YYYY-MM-DD
  topic: string | null;
  createdAt: string;
}

export interface ExamItem {
  id: number;
  subjectId: number | null;
  title: string;
  examDate: string; // YYYY-MM-DD
  syllabusNotes: string | null;
  scoreObtained: string | null;
  maxScore: string | null;
}

export interface CertificationItem {
  id: number;
  title: string;
  issuer: string;
  issuedOn: string | null;
  expiryDate: string | null;
  documentId: number | null;
}

export interface SkillItem {
  id: number;
  name: string;
  level: string;
  hoursLogged: number;
}

export interface ApplicationItem {
  id: number;
  company: string;
  role: string;
  status: ApplicationStatus;
  appliedOn: string;
  nextFollowUp: string | null;
  notes: string | null;
}
