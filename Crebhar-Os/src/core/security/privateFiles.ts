import * as Crypto from 'expo-crypto';
import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

const VAULT_DIR_NAME = 'crebhar-vault';

function getVaultDirectory(): Directory {
  const dir = new Directory(Paths.document, VAULT_DIR_NAME);
  if (!dir.exists) {
    dir.create({ intermediates: true, idempotent: true });
  }
  return dir;
}

function getFileExtension(nameOrUri: string, mime: string): string {
  const cleanPath = nameOrUri.split('?')[0] ?? '';
  const lastDot = cleanPath.lastIndexOf('.');
  if (lastDot !== -1 && cleanPath.length - lastDot <= 6) {
    const ext = cleanPath.slice(lastDot).toLowerCase();
    if (/^\.[a-z0-9]+$/.test(ext)) {
      return ext;
    }
  }
  if (mime.includes('pdf')) return '.pdf';
  if (mime.includes('png')) return '.png';
  return '.jpg';
}

export interface SavedPrivateFile {
  uri: string;
  sizeBytes: number;
}

/**
 * Copies a camera/gallery/PDF file into Crebhar's app-private documentDirectory
 * so it stays invisible to the public system gallery.
 */
export async function importFileToPrivateVault(
  sourceUri: string,
  mime: string,
  originalName?: string
): Promise<SavedPrivateFile> {
  if (Platform.OS === 'web') {
    return { uri: sourceUri, sizeBytes: 0 };
  }

  const vaultDir = getVaultDirectory();
  const ext = getFileExtension(originalName ?? sourceUri, mime);
  const destName = `${Crypto.randomUUID()}${ext}`;
  const srcFile = new File(sourceUri);
  const destFile = new File(vaultDir, destName);

  await srcFile.copy(destFile);
  const sizeBytes = destFile.exists ? destFile.size : 0;

  return {
    uri: destFile.uri,
    sizeBytes,
  };
}

export function deletePrivateVaultFile(uri: string | null | undefined): void {
  if (!uri || Platform.OS === 'web') return;
  try {
    const file = new File(uri);
    if (file.exists) {
      file.delete();
    }
  } catch {
    // File may already have been removed
  }
}

export function clearAllPrivateVaultFiles(): void {
  if (Platform.OS === 'web') return;
  try {
    const dir = new Directory(Paths.document, VAULT_DIR_NAME);
    if (dir.exists) {
      dir.delete();
    }
  } catch {
    // Ignore cleanup errors
  }
}
