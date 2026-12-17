export type ExpiryBucket = 'expired' | '7d' | '30d' | '60d' | 'ok' | 'none';

export interface ExpiryStatusInfo {
  bucket: ExpiryBucket;
  daysLeft: number | null;
  label: string | null;
  isUrgent: boolean;
}

export interface SearchableDocumentLike {
  id: number;
  folderId: number;
  title: string;
  docType: string;
  issuer: string | null;
  tags: string | null;
  notes: string | null;
  expiryDate: string | null;
}

export function classifyExpiryStatus(
  expiryDate: string | null,
  referenceDate: Date = new Date()
): ExpiryStatusInfo {
  if (!expiryDate) {
    return { bucket: 'none', daysLeft: null, label: null, isUrgent: false };
  }
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(expiryDate.trim());
  if (!match) {
    return { bucket: 'none', daysLeft: null, label: null, isUrgent: false };
  }

  const target = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  const todayMidnight = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );
  const daysLeft = Math.round((target.getTime() - todayMidnight.getTime()) / (24 * 60 * 60 * 1000));

  if (daysLeft < 0) {
    return {
      bucket: 'expired',
      daysLeft,
      label: `${Math.abs(daysLeft)} din pehle expire`,
      isUrgent: true,
    };
  }
  if (daysLeft === 0) {
    return { bucket: '7d', daysLeft: 0, label: 'Aaj expire', isUrgent: true };
  }
  if (daysLeft <= 7) {
    return { bucket: '7d', daysLeft, label: `${daysLeft} din me expire`, isUrgent: true };
  }
  if (daysLeft <= 30) {
    return { bucket: '30d', daysLeft, label: `${daysLeft} din me expire`, isUrgent: true };
  }
  if (daysLeft <= 60) {
    return { bucket: '60d', daysLeft, label: `${daysLeft} din me expire`, isUrgent: true };
  }
  return { bucket: 'ok', daysLeft, label: `Valid (${expiryDate})`, isUrgent: false };
}

export function filterDocumentsByQuery<T extends SearchableDocumentLike>(
  docs: readonly T[],
  folderNameById: ReadonlyMap<number, string>,
  rawQuery: string
): T[] {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return [...docs];
  const tokens = q.split(/\s+/).filter(Boolean);

  return docs.filter((doc) => {
    const folderName = folderNameById.get(doc.folderId) ?? '';
    const haystack = [
      doc.title,
      doc.docType,
      doc.issuer ?? '',
      doc.tags ?? '',
      doc.notes ?? '',
      folderName,
    ]
      .join(' ')
      .toLowerCase();

    return tokens.every((tok) => haystack.includes(tok));
  });
}
