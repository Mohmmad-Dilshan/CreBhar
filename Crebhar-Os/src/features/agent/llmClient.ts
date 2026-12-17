import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import {
  redactSensitiveTextForLlm,
  sanitizeContextForLlm,
  type RawContextForSanitization,
} from './privacyFilter';
import type { AgentProposedAction, LlmSettingsConfig } from './types';

export const LLM_API_KEY_SECURE_KEY = 'crebhar_llm_api_key_v1';
const LLM_CONFIG_STORAGE_KEY = 'crebhar.agent.llm_config_v1';

export const DEFAULT_LLM_CONFIG: LlmSettingsConfig = {
  enabled: false,
  endpointUrl: 'https://api.openai.com/v1/chat/completions',
  model: 'gpt-4o-mini',
  permissions: {
    tasks: true,
    money: false,
    study: true,
    work: false,
    travel: false,
    vaultMetadata: false,
  },
};

export async function loadLlmConfig(): Promise<LlmSettingsConfig> {
  try {
    const raw = await AsyncStorage.getItem(LLM_CONFIG_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_LLM_CONFIG, permissions: { ...DEFAULT_LLM_CONFIG.permissions } };
    const p = JSON.parse(raw) as Partial<LlmSettingsConfig>;
    return {
      enabled: typeof p.enabled === 'boolean' ? p.enabled : false,
      endpointUrl:
        typeof p.endpointUrl === 'string' && p.endpointUrl.trim()
          ? p.endpointUrl.trim()
          : DEFAULT_LLM_CONFIG.endpointUrl,
      model:
        typeof p.model === 'string' && p.model.trim() ? p.model.trim() : DEFAULT_LLM_CONFIG.model,
      permissions: {
        tasks: p.permissions?.tasks ?? true,
        money: p.permissions?.money ?? false,
        study: p.permissions?.study ?? true,
        work: p.permissions?.work ?? false,
        travel: p.permissions?.travel ?? false,
        vaultMetadata: p.permissions?.vaultMetadata ?? false,
      },
    };
  } catch {
    return { ...DEFAULT_LLM_CONFIG, permissions: { ...DEFAULT_LLM_CONFIG.permissions } };
  }
}

export async function saveLlmConfig(config: LlmSettingsConfig): Promise<void> {
  try {
    await AsyncStorage.setItem(LLM_CONFIG_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Non-fatal
  }
}

export async function loadLlmApiKey(): Promise<string> {
  if (Platform.OS === 'web') return '';
  try {
    return (await SecureStore.getItemAsync(LLM_API_KEY_SECURE_KEY)) ?? '';
  } catch {
    return '';
  }
}

export async function saveLlmApiKey(apiKey: string): Promise<void> {
  if (Platform.OS === 'web') return;
  const clean = apiKey.trim();
  if (!clean) {
    await SecureStore.deleteItemAsync(LLM_API_KEY_SECURE_KEY);
  } else {
    await SecureStore.setItemAsync(LLM_API_KEY_SECURE_KEY, clean);
  }
}

export async function runOptionalLlmQuery(params: {
  prompt: string;
  config: LlmSettingsConfig;
  apiKey: string;
  workspaceId: number;
  rawContext: RawContextForSanitization;
}): Promise<{ replyText: string; proposedAction: AgentProposedAction | null }> {
  if (!params.config.enabled) {
    throw new Error('Optional LLM Mode Settings me OFF hai');
  }
  const key = params.apiKey.trim();
  if (!key) {
    throw new Error('API key SecureStore me save nahi hai');
  }
  if (!params.config.endpointUrl.startsWith('https://')) {
    throw new Error('Sirf HTTPS LLM endpoints allowed hain');
  }

  const safeContext = sanitizeContextForLlm(params.rawContext);
  const safePrompt = redactSensitiveTextForLlm(params.prompt);

  const systemPrompt =
    'You are Crebhar Personal Agent (concise Hinglish/English). Answer briefly using ONLY the sanitized JSON context provided. ' +
    'If the user asks to perform an action (create_task, create_transaction, create_idea), return JSON: {"reply":"...","action":{"kind":"create_task|create_transaction|create_idea","title":"...","payload":{...}}}. Never invent personal IDs or file paths.';

  const res = await fetch(params.config.endpointUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify({
      model: params.config.model,
      temperature: 0.2,
      messages: [
        { role: 'system', content: systemPrompt },
        {
          role: 'user',
          content: `Context:\n${JSON.stringify(safeContext)}\n\nUser request: ${safePrompt}`,
        },
      ],
    }),
  });

  if (!res.ok) {
    throw new Error(`LLM request failed (${res.status})`);
  }

  const json = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const content = json.choices?.[0]?.message?.content?.trim() ?? 'Koi jawab nahi mila.';

  try {
    const startBrace = content.indexOf('{');
    const endBrace = content.lastIndexOf('}');
    if (startBrace !== -1 && endBrace > startBrace) {
      const parsed = JSON.parse(content.slice(startBrace, endBrace + 1)) as {
        reply?: string;
        action?: {
          kind?: AgentProposedAction['kind'];
          title?: string;
          payload?: Record<string, string | number | boolean | null>;
        };
      };
      if (parsed.reply) {
        const proposedAction: AgentProposedAction | null = parsed.action?.kind
          ? {
              kind: parsed.action.kind,
              title: parsed.action.title ?? 'Confirm Action',
              summary: parsed.reply,
              workspaceId: params.workspaceId,
              destructive: parsed.action.kind === 'delete_task',
              payload: parsed.action.payload ?? {},
            }
          : null;
        return { replyText: parsed.reply, proposedAction };
      }
    }
  } catch {
    // Plain text reply fallback
  }

  return { replyText: content, proposedAction: null };
}
