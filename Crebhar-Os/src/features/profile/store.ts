import { create } from 'zustand';

import { deletePrivateVaultFile, importFileToPrivateVault } from '@/core/security';

import {
  addProfileFieldRecord,
  deleteProfileFieldRecord,
  getOrCreateProfile,
  listProfileFields,
  saveProfileRecord,
} from './repository';
import type { AddProfileFieldInput, ProfileField, UpdateProfileInput, UserProfile } from './types';

interface ProfileState {
  profile: UserProfile | null;
  fields: ProfileField[];
  hydrated: boolean;
  loading: boolean;
  error: string | null;

  hydrate: () => Promise<void>;
  saveProfile: (input: UpdateProfileInput) => Promise<boolean>;
  updatePhoto: (sourceUri: string) => Promise<boolean>;
  addField: (input: AddProfileFieldInput) => Promise<ProfileField | null>;
  deleteField: (fieldId: number) => Promise<void>;
  clearError: () => void;
}

export const useProfileStore = create<ProfileState>((set, get) => ({
  profile: null,
  fields: [],
  hydrated: false,
  loading: false,
  error: null,

  hydrate: async () => {
    if (get().loading) return;
    set({ loading: true, error: null });
    try {
      const [userProfile, customFields] = await Promise.all([
        getOrCreateProfile(),
        listProfileFields(),
      ]);
      set({ profile: userProfile, fields: customFields, hydrated: true, loading: false });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Profile load nahi ho payi';
      set({ loading: false, hydrated: true, error: message });
    }
  },

  saveProfile: async (input) => {
    set({ error: null });
    try {
      const updated = await saveProfileRecord(input);
      set({ profile: updated });
      return true;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Profile save nahi ho payi';
      set({ error: message });
      return false;
    }
  },

  updatePhoto: async (sourceUri) => {
    const current = get().profile;
    if (!current) return false;

    try {
      const saved = await importFileToPrivateVault(sourceUri, 'image/jpeg');
      const oldPhoto = current.photoPath;
      const updated = await saveProfileRecord({
        ...current,
        photoPath: saved.uri,
      });
      if (oldPhoto && oldPhoto !== saved.uri) {
        deletePrivateVaultFile(oldPhoto);
      }
      set({ profile: updated });
      return true;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Photo save nahi ho payi';
      set({ error: message });
      return false;
    }
  },

  addField: async (input) => {
    set({ error: null });
    try {
      const created = await addProfileFieldRecord(input);
      set((state) => ({ fields: [...state.fields, created] }));
      return created;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Field add nahi ho paya';
      set({ error: message });
      return null;
    }
  },

  deleteField: async (fieldId) => {
    await deleteProfileFieldRecord(fieldId);
    set((state) => ({
      fields: state.fields.filter((f) => f.id !== fieldId),
    }));
  },

  clearError: () => set({ error: null }),
}));
