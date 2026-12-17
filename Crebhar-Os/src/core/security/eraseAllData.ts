import AsyncStorage from '@react-native-async-storage/async-storage';
import { cancelAllScheduledNotificationsAsync } from 'expo-notifications';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import {
  accounts,
  agentMessages,
  applications,
  bills,
  budgets,
  categories,
  certifications,
  checklistItems,
  checklists,
  docFiles,
  docFolders,
  documents,
  education,
  exams,
  focusSessions,
  getDb,
  goals,
  habitLogs,
  habits,
  homeItems,
  ideas,
  importantDays,
  loans,
  milestones,
  monthlyReviews,
  notes,
  profile,
  profileFields,
  projects,
  settings,
  skills,
  studySessions,
  subjects,
  tasks,
  timeEntries,
  transactions,
  tripItems,
  trips,
  workLogs,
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
    await tx.delete(agentMessages);
    await tx.delete(homeItems);
    await tx.delete(tripItems);
    await tx.delete(trips);
    await tx.delete(workLogs);
    await tx.delete(timeEntries);
    await tx.delete(projects);
    await tx.delete(applications);
    await tx.delete(skills);
    await tx.delete(certifications);
    await tx.delete(exams);
    await tx.delete(studySessions);
    await tx.delete(subjects);
    await tx.delete(habitLogs);
    await tx.delete(habits);
    await tx.delete(focusSessions);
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
  if (Platform.OS !== 'web') {
    try {
      await SecureStore.deleteItemAsync('crebhar_llm_api_key_v1');
    } catch {
      // Ignore if unset
    }
  }

  try {
    await AsyncStorage.clear();
  } catch {
    // Non-fatal on web/mock
  }
}
