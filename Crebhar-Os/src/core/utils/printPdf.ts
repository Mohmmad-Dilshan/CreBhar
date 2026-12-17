import { File } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

export const A4_WIDTH_PT = 595;
export const A4_HEIGHT_PT = 842;

export async function fileUriToDataUrl(uri: string, mime: string): Promise<string | null> {
  if (Platform.OS === 'web') return uri;
  try {
    const file = new File(uri);
    if (!file.exists) return null;
    const b64 = await file.base64();
    const cleanMime = mime || 'image/jpeg';
    return `data:${cleanMime};base64,${b64}`;
  } catch {
    return null;
  }
}

export async function printA4Html(html: string): Promise<void> {
  await Print.printAsync({
    html,
    width: A4_WIDTH_PT,
    height: A4_HEIGHT_PT,
  });
}

export async function createA4PdfFile(html: string): Promise<string> {
  const result = await Print.printToFileAsync({
    html,
    width: A4_WIDTH_PT,
    height: A4_HEIGHT_PT,
  });
  return result.uri;
}

export async function shareLocalFile(
  fileUri: string,
  mimeType: string,
  dialogTitle: string
): Promise<boolean> {
  const available = await Sharing.isAvailableAsync();
  if (!available) return false;
  await Sharing.shareAsync(fileUri, {
    mimeType,
    dialogTitle,
    UTI: mimeType === 'application/pdf' ? 'com.adobe.pdf' : undefined,
  });
  return true;
}
