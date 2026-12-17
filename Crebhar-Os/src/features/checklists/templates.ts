import type {
  Checklist,
  ChecklistItem,
  ChecklistItemReadiness,
  ChecklistTemplateKind,
  VaultDocMetadataLike,
} from './types';

export interface ChecklistTemplateDef {
  kind: ChecklistTemplateKind;
  title: string;
  items: string[];
}

export const CHECKLIST_TEMPLATES: ChecklistTemplateDef[] = [
  {
    kind: 'job',
    title: 'Job Application Packet',
    items: [
      'Updated Resume PDF',
      'Passport Photo (recent)',
      'PAN Card copy',
      'Aadhaar Card copy',
      '10th & 12th Marksheets',
      'Degree / Latest Marksheet',
      'Experience / Relieving Letter',
    ],
  },
  {
    kind: 'kyc',
    title: 'Bank / Demat KYC',
    items: [
      'PAN Card',
      'Aadhaar Card (front + back)',
      'Passport Size Photos (2x)',
      'Address Proof / Rent Agreement',
      'Cancelled Cheque / Passbook',
    ],
  },
  {
    kind: 'travel',
    title: 'Travel Document Check',
    items: [
      'Government Photo ID / Passport',
      'Flight / Train Tickets PDF',
      'Hotel / Stay Booking Confirmation',
      'Emergency Contact & Health Info',
      'Travel Insurance Policy',
    ],
  },
  {
    kind: 'admission',
    title: 'College / Exam Admission',
    items: [
      'Admit Card / Score Card',
      '10th Marksheet & Certificate',
      '12th Marksheet & Certificate',
      'TC / Migration Certificate',
      'Character Certificate',
      'Passport Photos (4x)',
      'Aadhaar Card + Fee Receipt',
    ],
  },
];

function parseDateKeyLocal(dateStr: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Number.isNaN(d.getTime()) ? null : d;
}

export function evaluateChecklistDocReadiness(
  item: ChecklistItem,
  docs: readonly VaultDocMetadataLike[],
  referenceDate: Date = new Date()
): ChecklistItemReadiness {
  if (item.documentId === null) {
    return { state: 'unlinked', daysLeft: null, docTitle: null };
  }
  const doc = docs.find((d) => d.id === item.documentId);
  if (!doc) {
    return { state: 'missing_doc', daysLeft: null, docTitle: null };
  }
  if (!doc.expiryDate) {
    return { state: 'ready', daysLeft: null, docTitle: doc.title };
  }
  const exp = parseDateKeyLocal(doc.expiryDate);
  if (!exp) {
    return { state: 'ready', daysLeft: null, docTitle: doc.title };
  }
  const todayStart = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );
  const daysLeft = Math.round((exp.getTime() - todayStart.getTime()) / (24 * 60 * 60 * 1000));
  if (daysLeft < 0) {
    return { state: 'expired', daysLeft, docTitle: doc.title };
  }
  if (daysLeft <= 60) {
    return { state: 'expiring_soon', daysLeft, docTitle: doc.title };
  }
  return { state: 'ready', daysLeft, docTitle: doc.title };
}

export function computeChecklistSummary(
  checklist: Checklist,
  items: readonly ChecklistItem[],
  docs: readonly VaultDocMetadataLike[],
  referenceDate: Date = new Date()
): {
  doneCount: number;
  totalCount: number;
  linkedDocIds: number[];
  warningCount: number;
  expiredCount: number;
} {
  const mine = items.filter((i) => i.checklistId === checklist.id);
  let warningCount = 0;
  let expiredCount = 0;
  const linkedDocIds: number[] = [];

  for (const item of mine) {
    const r = evaluateChecklistDocReadiness(item, docs, referenceDate);
    if (item.documentId !== null && r.docTitle !== null) {
      linkedDocIds.push(item.documentId);
    }
    if (r.state === 'expired' || r.state === 'missing_doc') {
      expiredCount += 1;
    } else if (r.state === 'expiring_soon') {
      warningCount += 1;
    }
  }

  return {
    doneCount: mine.filter((i) => i.done).length,
    totalCount: mine.length,
    linkedDocIds: Array.from(new Set(linkedDocIds)),
    warningCount,
    expiredCount,
  };
}
