export type ChecklistTemplateKind = 'job' | 'kyc' | 'travel' | 'admission' | 'custom';

export interface Checklist {
  id: number;
  workspaceId: number;
  title: string;
  templateKind: ChecklistTemplateKind;
  createdAt: string;
  updatedAt: string;
}

export interface ChecklistItem {
  id: number;
  checklistId: number;
  title: string;
  done: boolean;
  documentId: number | null;
  sortOrder: number;
}

export interface VaultDocMetadataLike {
  id: number;
  title: string;
  expiryDate: string | null;
}

export type DocReadinessState = 'unlinked' | 'missing_doc' | 'expired' | 'expiring_soon' | 'ready';

export interface ChecklistItemReadiness {
  state: DocReadinessState;
  daysLeft: number | null;
  docTitle: string | null;
}
