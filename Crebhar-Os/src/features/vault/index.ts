export {
  appendPageToDocumentRecord,
  createDocumentRecord,
  createEducationRecord,
  createFolderRecord,
  DEFAULT_VAULT_FOLDERS,
  deleteDocFileRecord,
  deleteDocumentRecord,
  deleteEducationRecord,
  listAllDocFiles,
  listEducationEntries,
  listVaultDocuments,
  persistPageOrder,
  seedDefaultFoldersIfEmpty,
} from './repository';
export { useVaultStore } from './store';
export type {
  CreateDocumentInput,
  CreateEducationInput,
  EducationEntry,
  PickedPageInput,
  VaultDocFile,
  VaultDocument,
  VaultFolder,
} from './types';
