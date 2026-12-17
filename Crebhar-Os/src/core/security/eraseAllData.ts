import AsyncStorage from '@react-native-async-storage/async-storage';
import { cancelAllScheduledNotificationsAsync } from 'expo-notifications';
import { Platform } from 'react-native';

import {
  accounts,
  bills,
  budgets,
  categories,
  checklistItems,
  checklists,
  docFiles,
  docFolders,
  documents,
  education,
  getDb,
  goals,
  ideas,
  importantDays,
  loans,
  milestones,
  monthlyReviews,
  notes,
  profile,
  profileFields,
  settings,
  tasks,
  transactions,
  workspaces,
  type CrebharDatabase,
} from '@/core/db';

import { clearAllPrivateVaultFiles } from './privateFiles';
import { wipeVaultSecurityKeys } from './vaultLock';

export const ERASE_CONFIRMATION_PHRASE = 'ERASE ALL';

export function isValidEraseConfirmation(typed: string): boolean {
  return typed.trim().toUpperCase() === ERASE_CONFIRMATION_PHRASE;
}

/**
 * Permanently erases all Crebhar user data across SQLite, private Vault files,
 * SecureStore PIN/key material, AsyncStorage preferences, and scheduled notifications.
 */
export async function eraseAllCrebharData(database?: CrebharDatabase): Promise<void> {
  if (Platform.OS !== 'web') {
    try {
      await cancelAllScheduledNotificationsAsync();
    } catch {
      // Continue wiping local storage
    }
  }

  const db = database ?? (await getDb());
  await db.transaction(async (tx) => {
    await tx.delete(checklistItems);
    await tx.delete(checklists);
    await tx.delete(notes);
    await tx.delete(ideas);
    await tx.delete(milestones);
    await tx.delete(goals);
    await tx.delete(monthlyReviews);
    await tx.delete(importantDays);
    await tx.delete(loans);
    await tx.delete(bills);
    await tx.delete(budgets);
    await tx.delete(transactions);
    await tx.delete(categories);
    await tx.delete(accounts);
    await tx.delete(workspaces);
    await tx.delete(education);
    await tx.delete(docFiles);
    await tx.delete(documents);
    await tx.delete(docFolders);
    await tx.delete(profileFields);
    await tx.delete(profile);
    await tx.delete(settings);
    await tx.delete(tasks);
  });

  clearAllPrivateVaultFiles();
  await wipeVaultSecurityKeys();

  try {
    await AsyncStorage.clear();
  } catch {
    // Non-fatal on web/mock
  }
}
