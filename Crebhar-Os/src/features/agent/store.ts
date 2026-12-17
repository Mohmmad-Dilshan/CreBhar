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
  markActionConfirmed: (messageId: number) => void;
  clearHistory: () => Promise<void>;
  updateLlmConfig: (config: LlmSettingsConfig) => Promise<void>;
  updateApiKey: (apiKey: string) => Promise<void>;
}

export const useAgentStore = create<AgentState>((set) => ({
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

  markActionConfirmed: (messageId) => {
    set((s) => ({
      messages: s.messages.map((m) =>
        m.id === messageId && m.proposedAction
          ? { ...m, proposedAction: { ...m.proposedAction, confirmed: true } }
          : m
      ),
    }));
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
