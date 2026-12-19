import { create } from 'zustand';

import {
  createGoalRecord,
  createMilestoneRecord,
  deleteGoalRecord,
  deleteMilestoneRecord,
  listGoalsRecords,
  listMilestonesRecords,
  toggleMilestoneRecord,
  updateGoalValuesRecord,
} from './repository';
import type { CreateGoalInput, CreateMilestoneInput, Goal, GoalStatus, Milestone } from './types';

interface GoalsState {
  goals: Goal[];
  milestones: Milestone[];
  hydrated: boolean;

  hydrate: () => Promise<void>;
  addGoal: (input: CreateGoalInput) => Promise<Goal>;
  updateGoal: (
    goalId: number,
    patch: {
      title?: string;
      description?: string | null;
      unit?: string;
      targetValue?: number;
      deadline?: string | null;
    }
  ) => Promise<void>;
  setGoalValue: (goalId: number, nextValue: number) => Promise<void>;
  setGoalStatus: (goalId: number, status: GoalStatus) => Promise<void>;
  deleteGoal: (goalId: number) => Promise<void>;
  addMilestone: (input: CreateMilestoneInput) => Promise<Milestone>;
  toggleMilestone: (milestoneId: number) => Promise<void>;
  deleteMilestone: (milestoneId: number) => Promise<void>;
}

export const useGoalsStore = create<GoalsState>((set, get) => ({
  goals: [],
  milestones: [],
  hydrated: false,

  hydrate: async () => {
    const [goalsList, milestonesList] = await Promise.all([
      listGoalsRecords(),
      listMilestonesRecords(),
    ]);
    set({ goals: goalsList, milestones: milestonesList, hydrated: true });
  },

  addGoal: async (input) => {
    const created = await createGoalRecord(input);
    set((s) => ({ goals: [created, ...s.goals] }));
    return created;
  },

  updateGoal: async (goalId, patch) => {
    const updated = await updateGoalValuesRecord(goalId, patch);
    if (updated) {
      set((s) => ({
        goals: s.goals.map((g) => (g.id === goalId ? updated : g)),
      }));
    }
  },

  setGoalValue: async (goalId, nextValue) => {
    const existing = get().goals.find((g) => g.id === goalId);
    if (!existing) return;
    const bounded = Math.max(0, Math.trunc(nextValue));
    const nextStatus: GoalStatus =
      bounded >= existing.targetValue
        ? 'done'
        : existing.status === 'done'
          ? 'active'
          : existing.status;
    const updated = await updateGoalValuesRecord(goalId, {
      currentValue: bounded,
      status: nextStatus,
    });
    if (updated) {
      set((s) => ({
        goals: s.goals.map((g) => (g.id === goalId ? updated : g)),
      }));
    }
  },

  setGoalStatus: async (goalId, status) => {
    const updated = await updateGoalValuesRecord(goalId, { status });
    if (updated) {
      set((s) => ({
        goals: s.goals.map((g) => (g.id === goalId ? updated : g)),
      }));
    }
  },

  deleteGoal: async (goalId) => {
    const ok = await deleteGoalRecord(goalId);
    if (ok) {
      set((s) => ({
        goals: s.goals.filter((g) => g.id !== goalId),
        milestones: s.milestones.filter((m) => m.goalId !== goalId),
      }));
    }
  },

  addMilestone: async (input) => {
    const created = await createMilestoneRecord(input);
    set((s) => ({ milestones: [...s.milestones, created] }));
    return created;
  },

  toggleMilestone: async (milestoneId) => {
    const existing = get().milestones.find((m) => m.id === milestoneId);
    if (!existing) return;
    const updated = await toggleMilestoneRecord(milestoneId, !existing.done);
    if (updated) {
      set((s) => ({
        milestones: s.milestones.map((m) => (m.id === milestoneId ? updated : m)),
      }));
    }
  },

  deleteMilestone: async (milestoneId) => {
    const ok = await deleteMilestoneRecord(milestoneId);
    if (ok) {
      set((s) => ({
        milestones: s.milestones.filter((m) => m.id !== milestoneId),
      }));
    }
  },
}));
