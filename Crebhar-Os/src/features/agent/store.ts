import { create } from 'zustand';

import {
  DEFAULT_LLM_CONFIG,
  loadLlmApiKey,
  loadLlmConfig,
  saveLlmApiKey,
  saveLlmConfig,
} from './llmClient';
import {
  clearAgentMessagesRecord,
  createAgentMessageRecord,
  listAgentMessagesRecords,
  updateAgentMessageActionRecord,
} from './repository';
import type { AgentMessage, AgentMode, AgentProposedAction, LlmSettingsConfig } from './types';

interface AgentState {
  messages: AgentMessage[];
  llmConfig: LlmSettingsConfig;
  hasApiKey: boolean;
  hydrated: boolean;

  hydrate: () => Promise<void>;
  appendMessage: (input: {
    role: 'user' | 'assistant';
    text: string;
    proposedAction?: AgentProposedAction | null;
    mode: AgentMode;
  }) => Promise<AgentMessage>;
  markActionConfirmed: (messageId: number) => Promise<void>;
  clearHistory: () => Promise<void>;
  updateLlmConfig: (config: LlmSettingsConfig) => Promise<void>;
  updateApiKey: (apiKey: string) => Promise<void>;
}

export const useAgentStore = create<AgentState>((set, get) => ({
  messages: [],
  llmConfig: { ...DEFAULT_LLM_CONFIG, permissions: { ...DEFAULT_LLM_CONFIG.permissions } },
  hasApiKey: false,
  hydrated: false,

  hydrate: async () => {
    const [msgs, cfg, key] = await Promise.all([
      listAgentMessagesRecords(),
      loadLlmConfig(),
      loadLlmApiKey(),
    ]);
    set({
      messages: msgs,
      llmConfig: cfg,
      hasApiKey: key.trim().length > 0,
      hydrated: true,
    });
  },

  appendMessage: async (input) => {
    const created = await createAgentMessageRecord(input);
    set((s) => ({ messages: [...s.messages, created] }));
    return created;
  },

  markActionConfirmed: async (messageId) => {
    const target = get().messages.find((m) => m.id === messageId);
    if (!target?.proposedAction || target.proposedAction.confirmed) return;
    const updatedAction: AgentProposedAction = { ...target.proposedAction, confirmed: true };
    set((s) => ({
      messages: s.messages.map((m) =>
        m.id === messageId ? { ...m, proposedAction: updatedAction } : m
      ),
    }));
    await updateAgentMessageActionRecord(messageId, updatedAction);
  },

  clearHistory: async () => {
    await clearAgentMessagesRecord();
    set({ messages: [] });
  },

  updateLlmConfig: async (config) => {
    await saveLlmConfig(config);
    set({ llmConfig: config });
  },

  updateApiKey: async (apiKey) => {
    await saveLlmApiKey(apiKey);
    set({ hasApiKey: apiKey.trim().length > 0 });
  },
}));
