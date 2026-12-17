import type { ProfileField, UserProfile } from '@/features/profile';
import type { EducationEntry } from '@/features/vault';

export interface PrintableImageItem {
  title: string;
  dataUrl: string;
}

export function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatWatermarkHtml(purpose?: string | null, dateStr?: string): string {
  const clean = purpose?.trim();
  if (!clean) return '';
  const today = dateStr ?? new Date().toISOString().slice(0, 10);
  return `<div class="watermark">For ${escapeHtml(clean)} only · ${escapeHtml(today)}</div>`;
}

function wrapA4Html(title: string, bodyCss: string, pagesHtml: string): string {
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<title>${escapeHtml(title)}</title>
<style>
  @page { size: A4 portrait; margin: 14mm; }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    color: #14213D;
    background: #ffffff;
  }
  .page {
    position: relative;
    width: 100%;
    min-height: 262mm;
    page-break-after: always;
    overflow: hidden;
  }
  .page:last-child { page-break-after: auto; }
  .watermark {
    position: absolute;
    top: 48%;
    left: 50%;
    transform: translate(-50%, -50%) rotate(-32deg);
    font-size: 24px;
    font-weight: 800;
    letter-spacing: 0.04em;
    color: rgba(20, 33, 61, 0.14);
    border: 2px dashed rgba(20, 33, 61, 0.16);
    padding: 8px 18px;
    border-radius: 8px;
    white-space: nowrap;
    pointer-events: none;
    z-index: 20;
  }
  .footer {
    margin-top: 8mm;
    font-size: 10px;
    color: #6B7385;
    text-align: center;
  }
  ${bodyCss}
</style>
</head>
<body>${pagesHtml}</body>
</html>`;
}

export function buildSingleOrBundleA4Html(params: {
  title: string;
  images: readonly PrintableImageItem[];
  watermarkPurpose?: string | null;
  dateStr?: string;
}): string {
  const wm = formatWatermarkHtml(params.watermarkPurpose, params.dateStr);
  const pages = params.images
    .map(
      (img, idx) => `
    <div class="page doc-page">
      ${wm}
      <div class="doc-head">
        <strong>${escapeHtml(img.title)}</strong>
        <span>Page ${idx + 1} of ${params.images.length}</span>
      </div>
      <div class="doc-img-wrap">
        <img src="${img.dataUrl}" alt="${escapeHtml(img.title)}" />
      </div>
      <div class="footer">Crebhar Vault · A4 Print Ready</div>
    </div>`
    )
    .join('');

  return wrapA4Html(
    params.title,
    `
    .doc-page { display: flex; flex-direction: column; justify-content: space-between; }
    .doc-head { display: flex; justify-content: space-between; font-size: 12px; color: #6B7385; margin-bottom: 6mm; border-bottom: 1px solid #E5E7EB; padding-bottom: 3mm; }
    .doc-img-wrap { flex: 1; display: flex; align-items: center; justify-content: center; }
    .doc-img-wrap img { max-width: 100%; max-height: 235mm; object-fit: contain; border-radius: 4px; }
    `,
    pages || `<div class="page"><p>No printable image pages selected.</p></div>`
  );
}

export function buildIdFrontBackA4Html(params: {
  title: string;
  frontDataUrl: string;
  backDataUrl?: string | null;
  watermarkPurpose?: string | null;
  dateStr?: string;
}): string {
  const wm = formatWatermarkHtml(params.watermarkPurpose, params.dateStr);
  const backBox = params.backDataUrl
    ? `<div class="id-slot"><div class="slot-lbl">Back</div><img src="${params.backDataUrl}" alt="Back" /></div>`
    : '';

  const page = `
    <div class="page id-page">
      ${wm}
      <div class="sheet-title">${escapeHtml(params.title)} — Front + Back (A4)</div>
      <div class="id-stack">
        <div class="id-slot">
          <div class="slot-lbl">Front</div>
          <img src="${params.frontDataUrl}" alt="Front" />
        </div>
        ${backBox}
      </div>
      <div class="footer">Standard ID Card Proportion (85.6mm × 54mm) · Cut along dashed lines</div>
    </div>`;

  return wrapA4Html(
    params.title,
    `
    .id-page { display: flex; flex-direction: column; align-items: center; justify-content: space-between; }
    .sheet-title { font-size: 13px; font-weight: 700; color: #6B7385; margin-bottom: 8mm; }
    .id-stack { display: flex; flex-direction: column; gap: 16mm; align-items: center; width: 100%; }
    .id-slot {
      width: 120mm;
      height: 76mm;
      border: 1.5px dashed #9CA3AF;
      border-radius: 6px;
      padding: 3mm;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      position: relative;
    }
    .slot-lbl { position: absolute; top: -6mm; left: 0; font-size: 10px; font-weight: 700; color: #6B7385; }
    .id-slot img { width: 100%; height: 100%; object-fit: contain; }
    `,
    page
  );
}

export function buildPassportPhotoSheetA4Html(params: {
  photoDataUrl: string;
  count: 4 | 6 | 8;
  watermarkPurpose?: string | null;
  dateStr?: string;
}): string {
  const wm = formatWatermarkHtml(params.watermarkPurpose, params.dateStr);
  const cols = params.count === 4 ? 2 : params.count === 6 ? 3 : 4;
  const cells = Array.from({ length: params.count })
    .map(
      () =>
        `<div class="photo-cell"><img src="${params.photoDataUrl}" alt="Passport photo" /></div>`
    )
    .join('');

  const page = `
    <div class="page photo-page">
      ${wm}
      <div class="sheet-title">Passport Size Photo Sheet (${params.count} photos · 35mm × 45mm)</div>
      <div class="photo-grid">${cells}</div>
      <div class="footer">Crebhar Vault · Cut along dashed borders</div>
    </div>`;

  return wrapA4Html(
    `Passport Photos (${params.count})`,
    `
    .photo-page { display: flex; flex-direction: column; justify-content: space-between; }
    .sheet-title { font-size: 13px; font-weight: 700; color: #6B7385; margin-bottom: 10mm; text-align: center; }
    .photo-grid { display: grid; grid-template-columns: repeat(${cols}, 35mm); gap: 8mm; justify-content: center; align-content: start; flex: 1; }
    .photo-cell { width: 35mm; height: 45mm; border: 1px dashed #9CA3AF; padding: 1mm; background: #fff; }
    .photo-cell img { width: 100%; height: 100%; object-fit: cover; }
    `,
    page
  );
}

export function buildEducationBundleA4Html(params: {
  ownerName: string;
  education: readonly EducationEntry[];
  images: readonly PrintableImageItem[];
  watermarkPurpose?: string | null;
  dateStr?: string;
}): string {
  const wm = formatWatermarkHtml(params.watermarkPurpose, params.dateStr);
  const rows = params.education
    .map(
      (e) => `
      <tr>
        <td><strong>${escapeHtml(e.level)}</strong></td>
        <td>${escapeHtml(e.institute)}</td>
        <td>${escapeHtml(e.boardUniv ?? '-')}</td>
        <td>${escapeHtml(e.year ?? '-')}</td>
        <td>${escapeHtml(e.score ? `${e.score} ${e.scoreType}` : '-')}</td>
      </tr>`
    )
    .join('');

  const summaryPage = `
    <div class="page">
      ${wm}
      <h1>Education Bundle</h1>
      <p class="sub">${escapeHtml(params.ownerName || 'Crebhar Profile')} · Academic Summary</p>
      <table>
        <thead><tr><th>Level</th><th>Institute</th><th>Board / Univ</th><th>Year</th><th>Score</th></tr></thead>
        <tbody>${rows || '<tr><td colspan="5">No education records yet</td></tr>'}</tbody>
      </table>
      <div class="footer">Attached documents follow on next pages</div>
    </div>`;

  const docPages = params.images
    .map(
      (img, idx) => `
    <div class="page doc-page">
      ${wm}
      <div class="doc-head"><strong>${escapeHtml(img.title)}</strong><span>Attachment ${idx + 1}</span></div>
      <div class="doc-img-wrap"><img src="${img.dataUrl}" alt="${escapeHtml(img.title)}" /></div>
    </div>`
    )
    .join('');

  return wrapA4Html(
    'Education Bundle',
    `
    h1 { margin: 0 0 2mm; font-size: 24px; }
    .sub { color: #6B7385; margin: 0 0 8mm; font-size: 13px; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; }
    th, td { border: 1px solid #E5E7EB; padding: 3mm; text-align: left; }
    th { background: #F3F4F6; font-weight: 700; }
    .doc-page { display: flex; flex-direction: column; }
    .doc-head { display: flex; justify-content: space-between; font-size: 12px; color: #6B7385; margin-bottom: 6mm; border-bottom: 1px solid #E5E7EB; padding-bottom: 3mm; }
    .doc-img-wrap { flex: 1; display: flex; align-items: center; justify-content: center; }
    .doc-img-wrap img { max-width: 100%; max-height: 240mm; object-fit: contain; }
    `,
    summaryPage + docPages
  );
}

export function buildProfileCardA4Html(params: {
  profile: UserProfile;
  fields: readonly ProfileField[];
  education: readonly EducationEntry[];
  photoDataUrl?: string | null;
}): string {
  const { profile, fields, education, photoDataUrl } = params;

  const avatar = photoDataUrl
    ? `<img class="avatar" src="${photoDataUrl}" alt="Photo" />`
    : `<div class="avatar placeholder">${escapeHtml((profile.name || 'C').charAt(0).toUpperCase())}</div>`;

  const infoItem = (label: string, val: string | null) =>
    val
      ? `<div class="kv"><span>${escapeHtml(label)}</span><strong>${escapeHtml(val)}</strong></div>`
      : '';

  const customRows = fields
    .map(
      (f) =>
        `<div class="kv"><span>${escapeHtml(f.key)}</span><strong>${escapeHtml(f.value)}</strong></div>`
    )
    .join('');

  const eduRows = education
    .map(
      (e) =>
        `<li><strong>${escapeHtml(e.level)}</strong> — ${escapeHtml(e.institute)}${e.year ? ` (${escapeHtml(e.year)})` : ''}${e.score ? ` · ${escapeHtml(e.score)} ${escapeHtml(e.scoreType)}` : ''}</li>`
    )
    .join('');

  const page = `
    <div class="page">
      <div class="hero">
        ${avatar}
        <div>
          <h1>${escapeHtml(profile.name || 'Crebhar Profile')}</h1>
          <div class="meta">${escapeHtml([profile.phone, profile.email].filter(Boolean).join(' · ') || 'Personal Identity Card')}</div>
        </div>
      </div>

      <div class="grid">
        ${infoItem('Date of Birth', profile.dob)}
        ${infoItem('Blood Group', profile.bloodGroup)}
        ${infoItem('Current Address', profile.addressCurr)}
        ${infoItem('Permanent Address', profile.addressPerm)}
        ${infoItem(
          'Emergency Contact',
          [profile.emergencyName, profile.emergencyPhone].filter(Boolean).join(' · ') || null
        )}
        ${infoItem('Portfolio', profile.portfolioUrl)}
        ${infoItem('GitHub', profile.githubUrl)}
        ${infoItem('LinkedIn', profile.linkedinUrl)}
        ${customRows}
      </div>

      ${eduRows ? `<h2>Education</h2><ul>${eduRows}</ul>` : ''}
      <div class="footer">Generated offline by Crebhar Personal Life OS</div>
    </div>`;

  return wrapA4Html(
    `${profile.name || 'Crebhar'} Profile Card`,
    `
    .hero { display: flex; align-items: center; gap: 6mm; padding-bottom: 6mm; border-bottom: 2px solid #5B4BFF; margin-bottom: 7mm; }
    .avatar { width: 22mm; height: 22mm; border-radius: 50%; object-fit: cover; }
    .avatar.placeholder { background: #5B4BFF; color: #fff; display: flex; align-items: center; justify-content: center; font-size: 26px; font-weight: 800; }
    h1 { margin: 0 0 2mm; font-size: 26px; }
    .meta { color: #6B7385; font-size: 13px; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 4mm; }
    .kv { background: #F8FAFC; border: 1px solid #E5E7EB; border-radius: 6px; padding: 3.5mm; }
    .kv span { display: block; font-size: 10px; color: #6B7385; margin-bottom: 1mm; text-transform: uppercase; letter-spacing: 0.04em; }
    .kv strong { font-size: 13px; color: #14213D; word-break: break-word; }
    h2 { margin: 8mm 0 3mm; font-size: 15px; color: #5B4BFF; }
    ul { margin: 0; padding-left: 5mm; line-height: 1.7; font-size: 13px; }
    `,
    page
  );
}
