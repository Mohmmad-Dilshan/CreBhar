export interface VaultFolder {
  id: number;
  name: string;
  icon: string;
  parentId: number | null;
  sortOrder: number;
  isDefault: boolean;
}

export interface VaultDocFile {
  id: number;
  documentId: number;
  path: string;
  mime: string;
  pageNo: number;
  sizeBytes: number;
}

export interface VaultDocument {
  id: number;
  folderId: number;
  title: string;
  docType: string;
  issuer: string | null;
  issueDate: string | null;
  expiryDate: string | null;
  numberLast4: string | null;
  tags: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface EducationEntry {
  id: number;
  level: string;
  institute: string;
  boardUniv: string | null;
  year: string | null;
  score: string | null;
  scoreType: string;
  documentId: number | null;
  sortOrder: number;
}

export interface PickedPageInput {
  sourceUri: string;
  mime: string;
  originalName?: string;
}

export interface CreateDocumentInput {
  folderId: number;
  title: string;
  docType?: string;
  issuer?: string | null;
  issueDate?: string | null;
  expiryDate?: string | null;
  numberLast4?: string | null;
  tags?: string | null;
  notes?: string | null;
  pages: PickedPageInput[];
}

export interface CreateEducationInput {
  level: string;
  institute: string;
  boardUniv?: string | null;
  year?: string | null;
  score?: string | null;
  scoreType?: string;
  documentId?: number | null;
}
