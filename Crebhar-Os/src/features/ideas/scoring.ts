import type { Idea, IdeaScores, IdeaVerdict } from './types';

function clamp1To5(n: number): number {
  if (!Number.isFinite(n)) return 3;
  return Math.max(1, Math.min(5, Math.round(n)));
}

/**
 * Idea Bank Score Formula (from MODULES-LIFEOS):
 * pos = impact*3 + fit*2 + speed*2   (range 7..35)
 * neg = effort*2 + cost              (range 3..15)
 * score = round(100 * (0.7 * (pos/35) + 0.3 * ((15 - neg)/12)))
 * >= 70 => Build now | 50-69 => Later | < 50 => Park / Drop
 */
export function computeIdeaScore(scores: IdeaScores): {
  impact: number;
  effort: number;
  cost: number;
  speed: number;
  fit: number;
  score: number;
  verdict: IdeaVerdict;
} {
  const impact = clamp1To5(scores.impact);
  const effort = clamp1To5(scores.effort);
  const cost = clamp1To5(scores.cost);
  const speed = clamp1To5(scores.speed);
  const fit = clamp1To5(scores.fit);

  const pos = impact * 3 + fit * 2 + speed * 2;
  const neg = effort * 2 + cost;
  const raw = 100 * (0.7 * (pos / 35) + 0.3 * ((15 - neg) / 12));
  const score = Math.max(0, Math.min(100, Math.round(raw)));
  const verdict: IdeaVerdict = score >= 70 ? 'build_now' : score >= 50 ? 'later' : 'park';

  return { impact, effort, cost, speed, fit, score, verdict };
}

export function getEffectiveIdeaVerdict(
  idea: Pick<Idea, 'verdict' | 'verdictOverride'>
): IdeaVerdict {
  return idea.verdictOverride ?? idea.verdict;
}

export function formatVerdictLabel(verdict: IdeaVerdict): string {
  if (verdict === 'build_now') return 'Build now';
  if (verdict === 'later') return 'Later';
  return 'Park / Drop';
}

export function filterIdeasByWorkspaces(
  list: readonly Idea[],
  workspaceIds: readonly number[] | null
): Idea[] {
  if (workspaceIds === null) return [...list];
  const allowed = new Set(workspaceIds);
  return list.filter((i) => allowed.has(i.workspaceId));
}
