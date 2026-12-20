export type AgentMode = 'rules' | 'llm';

export type AgentActionKind =
  | 'create_task'
  | 'create_transaction'
  | 'log_study'
  | 'create_idea'
  | 'create_note'
  | 'open_vault_search'
  | 'open_print_bundle'
  | 'delete_task';

export interface AgentProposedAction {
  kind: AgentActionKind;
  title: string;
  summary: string;
  workspaceId: number | null;
  destructive?: boolean;
  confirmed?: boolean;
  payload: Record<string, string | number | boolean | null>;
}

export interface AgentMessage {
  id: number;
  role: 'user' | 'assistant';
  text: string;
  proposedAction: AgentProposedAction | null;
  mode: AgentMode;
  createdAt: string;
}

export interface LlmModulePermissions {
  tasks: boolean;
  money: boolean;
  study: boolean;
  work: boolean;
  travel: boolean;
  vaultMetadata: boolean;
}

export type LlmProviderId = 'openai' | 'gemini' | 'groq' | 'openrouter' | 'custom';

export interface LlmSettingsConfig {
  enabled: boolean; // STRICT default OFF until key is saved/tested
  provider?: LlmProviderId;
  endpointUrl: string;
  model: string;
  permissions: LlmModulePermissions;
}

export interface WorkspaceLike {
  id: number;
  name: string;
  kind: string;
  archived: boolean;
}

export interface DocMetaLike {
  id: number;
  title: string;
  docType: string;
  expiryDate: string | null;
}

export interface AgentParserContext {
  workspaces: readonly WorkspaceLike[];
  activeWorkspaceId: number | null;
  docs: readonly DocMetaLike[];
  monthExpensePaise: number;
  monthIncomePaise: number;
  pendingReimbursementPaise: number;
  pendingTodayTasksCount: number;
  referenceDate?: Date;
}

export interface ParsedAgentReply {
  replyText: string;
  proposedAction: AgentProposedAction | null;
}
