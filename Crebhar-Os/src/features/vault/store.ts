import { create } from 'zustand';

import { scheduleDocumentExpiryAlerts } from '@/core/notifications';
import {
  authenticateWithBiometrics,
  getBiometricCapabilities,
  getBiometricPreference,
  hasVaultPinConfigured,
  setBiometricPreference,
  setupVaultPin,
  shouldAutoLock,
  verifyVaultPin,
} from '@/core/security';

import {
  appendPageToDocumentRecord,
  createDocumentRecord,
  createEducationRecord,
  createFolderRecord,
  deleteDocFileRecord,
  deleteDocumentRecord,
  deleteEducationRecord,
  listAllDocFiles,
  listEducationEntries,
  listVaultDocuments,
  persistPageOrder,
  seedDefaultFoldersIfEmpty,
} from './repository';
import type {
  CreateDocumentInput,
  CreateEducationInput,
  EducationEntry,
  PickedPageInput,
  VaultDocFile,
  VaultDocument,
  VaultFolder,
} from './types';

interface VaultState {
  folders: VaultFolder[];
  documents: VaultDocument[];
  files: VaultDocFile[];
  education: EducationEntry[];
  hydrated: boolean;
  loading: boolean;
  error: string | null;

  // Lock state
  lockChecked: boolean;
  pinConfigured: boolean;
  unlocked: boolean;
  biometricAvailable: boolean;
  biometricEnabled: boolean;
  backgroundedAtMs: number | null;

  initLockStatus: () => Promise<void>;
  configurePinAndUnlock: (pin: string) => Promise<boolean>;
  unlockWithPin: (pin: string) => Promise<boolean>;
  unlockWithBiometrics: () => Promise<boolean>;
  toggleBiometricEnabled: (enabled: boolean) => Promise<void>;
  lockVault: () => void;
  noteAppBackgrounded: () => void;
  checkAutoLockOnActive: () => void;

  hydrate: () => Promise<void>;
  addFolder: (name: string, parentId?: number | null) => Promise<VaultFolder | null>;
  addDocument: (input: CreateDocumentInput) => Promise<VaultDocument | null>;
  deleteDocument: (documentId: number) => Promise<void>;
  addPageToDocument: (documentId: number, page: PickedPageInput) => Promise<void>;
  moveDocumentPage: (documentId: number, fileId: number, direction: 'up' | 'down') => Promise<void>;
  removeDocumentPage: (fileId: number) => Promise<void>;
  addEducationEntry: (input: CreateEducationInput) => Promise<EducationEntry | null>;
  deleteEducationEntry: (entryId: number) => Promise<void>;
  clearError: () => void;
}

export const useVaultStore = create<VaultState>((set, get) => ({
  folders: [],
  documents: [],
  files: [],
  education: [],
  hydrated: false,
  loading: false,
  error: null,

  lockChecked: false,
  pinConfigured: false,
  unlocked: false,
  biometricAvailable: false,
  biometricEnabled: true,
  backgroundedAtMs: null,

  initLockStatus: async () => {
    try {
      const [pinConfigured, caps, bioEnabled] = await Promise.all([
        hasVaultPinConfigured(),
        getBiometricCapabilities(),
        getBiometricPreference(),
      ]);
      set({
        lockChecked: true,
        pinConfigured,
        biometricAvailable: caps.available && caps.enrolled,
        biometricEnabled: bioEnabled,
      });
    } catch {
      set({ lockChecked: true });
    }
  },

  configurePinAndUnlock: async (pin) => {
    set({ error: null });
    try {
      await setupVaultPin(pin);
      set({ pinConfigured: true, unlocked: true, backgroundedAtMs: null });
      await get().hydrate();
      return true;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'PIN set nahi ho paya';
      set({ error: message });
      return false;
    }
  },

  unlockWithPin: async (pin) => {
    set({ error: null });
    const ok = await verifyVaultPin(pin);
    if (!ok) {
      set({ error: 'Galat PIN. Dobara try karo.' });
      return false;
    }
    set({ unlocked: true, backgroundedAtMs: null });
    await get().hydrate();
    return true;
  },

  unlockWithBiometrics: async () => {
    set({ error: null });
    const ok = await authenticateWithBiometrics();
    if (!ok) {
      return false;
    }
    set({ unlocked: true, backgroundedAtMs: null });
    await get().hydrate();
    return true;
  },

  toggleBiometricEnabled: async (enabled) => {
    await setBiometricPreference(enabled);
    set({ biometricEnabled: enabled });
  },

  lockVault: () => {
    set({ unlocked: false, backgroundedAtMs: null });
  },

  noteAppBackgrounded: () => {
    if (get().unlocked) {
      set({ backgroundedAtMs: Date.now() });
    }
  },

  checkAutoLockOnActive: () => {
    const { unlocked, backgroundedAtMs } = get();
    if (unlocked && shouldAutoLock(backgroundedAtMs)) {
      set({ unlocked: false, backgroundedAtMs: null });
      return;
    }
    set({ backgroundedAtMs: null });
  },

  hydrate: async () => {
    if (get().loading) return;
    set({ loading: true, error: null });
    try {
      const [folders, docs, docFilesList, eduList] = await Promise.all([
        seedDefaultFoldersIfEmpty(),
        listVaultDocuments(),
        listAllDocFiles(),
        listEducationEntries(),
      ]);
      set({
        folders,
        documents: docs,
        files: docFilesList,
        education: eduList,
        hydrated: true,
        loading: false,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Vault load nahi ho paya';
      set({ loading: false, hydrated: true, error: message });
    }
  },

  addFolder: async (name, parentId = null) => {
    set({ error: null });
    try {
      const created = await createFolderRecord(name, parentId);
      set((state) => ({ folders: [...state.folders, created] }));
      return created;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Folder nahi bana';
      set({ error: message });
      return null;
    }
  },

  addDocument: async (input) => {
    set({ error: null });
    try {
      const { document, files } = await createDocumentRecord(input);
      set((state) => ({
        documents: [document, ...state.documents],
        files: [...state.files, ...files],
      }));
      if (document.expiryDate) {
        void scheduleDocumentExpiryAlerts({
          docId: document.id,
          title: document.title,
          expiryDate: document.expiryDate,
        });
      }
      return document;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Document save nahi ho paya';
      set({ error: message });
      return null;
    }
  },

  deleteDocument: async (documentId) => {
    set({ error: null });
    try {
      await deleteDocumentRecord(documentId);
      set((state) => ({
        documents: state.documents.filter((d) => d.id !== documentId),
        files: state.files.filter((f) => f.documentId !== documentId),
      }));
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Could not delete document.' });
    }
  },

  addPageToDocument: async (documentId, page) => {
    set({ error: null });
    try {
      const existingPages = get().files.filter((f) => f.documentId === documentId);
      const nextPageNo = existingPages.length + 1;
      const saved = await appendPageToDocumentRecord(documentId, page, nextPageNo);
      set((state) => ({ files: [...state.files, saved] }));
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Could not attach page.' });
    }
  },

  moveDocumentPage: async (documentId, fileId, direction) => {
    const docPages = get()
      .files.filter((f) => f.documentId === documentId)
      .sort((a, b) => a.pageNo - b.pageNo);
    const idx = docPages.findIndex((p) => p.id === fileId);
    if (idx === -1) return;

    const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= docPages.length) return;

    const reordered = [...docPages];
    const moving = reordered[idx];
    const swapWith = reordered[targetIdx];
    if (!moving || !swapWith) return;

    reordered[idx] = swapWith;
    reordered[targetIdx] = moving;

    const orderedIds = reordered.map((p) => p.id);
    const pageNoById = new Map<number, number>();
    reordered.forEach((p, i) => pageNoById.set(p.id, i + 1));

    set((state) => ({
      files: state.files.map((f) =>
        pageNoById.has(f.id) ? { ...f, pageNo: pageNoById.get(f.id) ?? f.pageNo } : f
      ),
    }));
    try {
      await persistPageOrder(orderedIds);
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Could not save page order.' });
    }
  },

  removeDocumentPage: async (fileId) => {
    const target = get().files.find((f) => f.id === fileId);
    if (!target) return;
    try {
      await deleteDocFileRecord(fileId, target.path);
      set((state) => ({
        files: state.files.filter((f) => f.id !== fileId),
      }));
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Could not remove page.' });
    }
  },

  addEducationEntry: async (input) => {
    set({ error: null });
    try {
      const created = await createEducationRecord(input);
      set((state) => ({
        education: [...state.education, created].sort((a, b) => a.sortOrder - b.sortOrder),
      }));
      return created;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Education entry nahi judi';
      set({ error: message });
      return null;
    }
  },

  deleteEducationEntry: async (entryId) => {
    try {
      await deleteEducationRecord(entryId);
      set((state) => ({
        education: state.education.filter((e) => e.id !== entryId),
      }));
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Could not delete entry.' });
    }
  },

  clearError: () => set({ error: null }),
}));
