import { asc, eq } from 'drizzle-orm';

import {
  getDb,
  profile,
  profileFields,
  type CrebharDatabase,
  type ProfileFieldRowRecord,
  type ProfileRowRecord,
} from '@/core/db';
import { isForbiddenSecretKey } from '@/core/security';

import type { AddProfileFieldInput, ProfileField, UpdateProfileInput, UserProfile } from './types';

function mapProfile(row: ProfileRowRecord): UserProfile {
  return {
    id: row.id,
    name: row.name,
    dob: row.dob ?? null,
    phone: row.phone ?? null,
    email: row.email ?? null,
    addressPerm: row.addressPerm ?? null,
    addressCurr: row.addressCurr ?? null,
    bloodGroup: row.bloodGroup ?? null,
    emergencyName: row.emergencyName ?? null,
    emergencyPhone: row.emergencyPhone ?? null,
    githubUrl: row.githubUrl ?? null,
    linkedinUrl: row.linkedinUrl ?? null,
    portfolioUrl: row.portfolioUrl ?? null,
    photoPath: row.photoPath ?? null,
    updatedAt: row.updatedAt,
  };
}

function mapField(row: ProfileFieldRowRecord): ProfileField {
  return {
    id: row.id,
    key: row.key,
    value: row.value,
    category: row.category,
    sortOrder: row.sortOrder,
  };
}

function cleanOptional(val: string | null | undefined): string | null {
  if (!val) return null;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export async function getOrCreateProfile(database?: CrebharDatabase): Promise<UserProfile> {
  const db = database ?? (await getDb());
  const rows = await db.select().from(profile).where(eq(profile.id, 1));
  if (rows[0]) {
    return mapProfile(rows[0]);
  }

  const nowIso = new Date().toISOString();
  const inserted = await db
    .insert(profile)
    .values({
      id: 1,
      name: '',
      updatedAt: nowIso,
    })
    .returning();

  if (!inserted[0]) {
    throw new Error('Profile initialize nahi ho payi');
  }
  return mapProfile(inserted[0]);
}

export async function saveProfileRecord(
  input: UpdateProfileInput,
  database?: CrebharDatabase
): Promise<UserProfile> {
  const db = database ?? (await getDb());
  await getOrCreateProfile(db);
  const nowIso = new Date().toISOString();

  const updated = await db
    .update(profile)
    .set({
      name: input.name.trim(),
      dob: cleanOptional(input.dob),
      phone: cleanOptional(input.phone),
      email: cleanOptional(input.email),
      addressPerm: cleanOptional(input.addressPerm),
      addressCurr: cleanOptional(input.addressCurr),
      bloodGroup: cleanOptional(input.bloodGroup),
      emergencyName: cleanOptional(input.emergencyName),
      emergencyPhone: cleanOptional(input.emergencyPhone),
      githubUrl: cleanOptional(input.githubUrl),
      linkedinUrl: cleanOptional(input.linkedinUrl),
      portfolioUrl: cleanOptional(input.portfolioUrl),
      photoPath: input.photoPath !== undefined ? cleanOptional(input.photoPath) : undefined,
      updatedAt: nowIso,
    })
    .where(eq(profile.id, 1))
    .returning();

  if (!updated[0]) {
    throw new Error('Profile save nahi ho payi');
  }
  return mapProfile(updated[0]);
}

export async function listProfileFields(database?: CrebharDatabase): Promise<ProfileField[]> {
  const db = database ?? (await getDb());
  const rows = await db
    .select()
    .from(profileFields)
    .orderBy(asc(profileFields.sortOrder), asc(profileFields.id));
  return rows.map(mapField);
}

export async function addProfileFieldRecord(
  input: AddProfileFieldInput,
  database?: CrebharDatabase
): Promise<ProfileField> {
  const cleanKey = input.key.trim();
  const cleanVal = input.value.trim();
  if (!cleanKey || !cleanVal) {
    throw new Error('Field ka naam aur value dono zaroori hain');
  }
  if (isForbiddenSecretKey(cleanKey)) {
    throw new Error('Security rule: Passwords, OTP, PIN, CVV ya card number save nahi kar sakte');
  }

  const db = database ?? (await getDb());
  const inserted = await db
    .insert(profileFields)
    .values({
      key: cleanKey,
      value: cleanVal,
      category: input.category?.trim() || 'General',
      sortOrder: 0,
    })
    .returning();

  if (!inserted[0]) {
    throw new Error('Custom field add nahi ho paya');
  }
  return mapField(inserted[0]);
}

export async function deleteProfileFieldRecord(
  fieldId: number,
  database?: CrebharDatabase
): Promise<void> {
  const db = database ?? (await getDb());
  await db.delete(profileFields).where(eq(profileFields.id, fieldId));
}

export function buildQuickShareText(user: UserProfile, fields: readonly ProfileField[]): string {
  const lines: string[] = [];
  if (user.name) lines.push(`Naam: ${user.name}`);
  if (user.phone) lines.push(`Phone: ${user.phone}`);
  if (user.email) lines.push(`Email: ${user.email}`);
  if (user.dob) lines.push(`DOB: ${user.dob}`);
  if (user.bloodGroup) lines.push(`Blood Group: ${user.bloodGroup}`);
  if (user.addressCurr) lines.push(`Address: ${user.addressCurr}`);
  else if (user.addressPerm) lines.push(`Address: ${user.addressPerm}`);
  if (user.emergencyName || user.emergencyPhone) {
    lines.push(
      `Emergency: ${[user.emergencyName, user.emergencyPhone].filter(Boolean).join(' · ')}`
    );
  }
  for (const field of fields) {
    lines.push(`${field.key}: ${field.value}`);
  }
  return lines.join('\n');
}
