import type { Goal, GoalProgressSummary, Milestone } from './types';

function clampPercent(val: number): number {
  return Math.max(0, Math.min(100, Math.round(val)));
}

/**
 * Computes deterministic goal progress from targetValue/currentValue and milestones.
 */
export function computeGoalProgress(
  goal: Goal,
  goalMilestones: readonly Milestone[],
  linkedTasksTotal = 0,
  linkedTasksDone = 0
): GoalProgressSummary {
  const target = Math.max(1, Math.trunc(goal.targetValue));
  const current = Math.max(0, Math.trunc(goal.currentValue));
  const numericPercent = goal.status === 'done' ? 100 : clampPercent((current / target) * 100);

  const totalMilestones = goalMilestones.length;
  const doneMilestones = goalMilestones.filter((m) => m.done).length;
  const milestonePercent =
    totalMilestones > 0 ? clampPercent((doneMilestones / totalMilestones) * 100) : null;

  let overallPercent: number;
  if (goal.status === 'done') {
    overallPercent = 100;
  } else if (milestonePercent !== null) {
    overallPercent =
      target > 1 && current > 0
        ? clampPercent((numericPercent + milestonePercent) / 2)
        : milestonePercent;
  } else {
    overallPercent = numericPercent;
  }

  return {
    numericPercent,
    milestonePercent,
    overallPercent,
    doneMilestones,
    totalMilestones,
    linkedTasksTotal,
    linkedTasksDone,
  };
}

export function filterGoalsByWorkspaces(
  allGoals: readonly Goal[],
  workspaceIds: readonly number[] | null
): Goal[] {
  if (workspaceIds === null) return [...allGoals];
  const allowed = new Set(workspaceIds);
  return allGoals.filter((g) => allowed.has(g.workspaceId));
}
