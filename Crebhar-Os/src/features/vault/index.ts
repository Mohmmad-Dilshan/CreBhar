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
export {
  buildEducationBundleA4Html,
  buildIdFrontBackA4Html,
  buildPassportPhotoSheetA4Html,
  buildProfileCardA4Html,
  buildSingleOrBundleA4Html,
  escapeHtml,
} from './printLayouts';
export type { PrintableImageItem } from './printLayouts';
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
