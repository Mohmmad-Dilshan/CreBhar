export type IdeaVerdict = 'build_now' | 'later' | 'park';

export type IdeaStatus = 'raw' | 'shortlisted' | 'building' | 'parked';

export interface IdeaScores {
  impact: number;
  effort: number;
  cost: number;
  speed: number;
  fit: number;
}

export interface Idea {
  id: number;
  workspaceId: number;
  title: string;
  problem: string | null;
  audience: string | null;
  impact: number;
  effort: number;
  cost: number;
  speed: number;
  fit: number;
  score: number;
  verdict: IdeaVerdict;
  verdictOverride: IdeaVerdict | null;
  notes: string | null;
  status: IdeaStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CreateIdeaInput {
  workspaceId: number;
  title: string;
  problem?: string | null;
  audience?: string | null;
  impact: number;
  effort: number;
  cost: number;
  speed: number;
  fit: number;
  verdictOverride?: IdeaVerdict | null;
  notes?: string | null;
}
