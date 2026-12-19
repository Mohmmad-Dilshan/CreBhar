import { asc, desc, eq } from 'drizzle-orm';

import {
  getDb,
  tripItems,
  trips,
  type CrebharDatabase,
  type TripItemRowRecord,
  type TripRowRecord,
} from '@/core/db';

import type { Trip, TripItem, TripItemKind, TripStatus } from './types';

function toTripStatus(raw: string): TripStatus {
  if (raw === 'ongoing' || raw === 'done') return raw;
  return 'upcoming';
}

function toTripItemKind(raw: string): TripItemKind {
  if (raw === 'itinerary' || raw === 'ticket') return raw;
  return 'packing';
}

const mapTrip = (r: TripRowRecord): Trip => ({
  id: r.id,
  workspaceId: r.workspaceId,
  title: r.title,
  destination: r.destination,
  startDate: r.startDate,
  endDate: r.endDate ?? null,
  budgetPaise: r.budgetPaise,
  notes: r.notes ?? null,
  status: toTripStatus(r.status),
  createdAt: r.createdAt,
});

const mapTripItem = (r: TripItemRowRecord): TripItem => ({
  id: r.id,
  tripId: r.tripId,
  kind: toTripItemKind(r.kind),
  title: r.title,
  dayDate: r.dayDate ?? null,
  done: Boolean(r.done),
  documentId: r.documentId ?? null,
  sortOrder: r.sortOrder,
});

export async function listTripsData(database?: CrebharDatabase): Promise<{
  trips: Trip[];
  items: TripItem[];
}> {
  const db = database ?? (await getDb());
  const [tripRows, itemRows] = await Promise.all([
    db.select().from(trips).orderBy(desc(trips.id)),
    db.select().from(tripItems).orderBy(asc(tripItems.sortOrder), asc(tripItems.id)),
  ]);
  return {
    trips: tripRows.map(mapTrip),
    items: itemRows.map(mapTripItem),
  };
}

export async function createTripWithItemsRecord(
  input: {
    workspaceId: number;
    title: string;
    destination: string;
    startDate: string;
    endDate?: string | null;
    budgetPaise?: number;
    initialPacking?: readonly string[];
  },
  database?: CrebharDatabase
): Promise<{ trip: Trip; items: TripItem[] }> {
  const title = input.title.trim();
  const destination = input.destination.trim();
  if (!title || !destination) throw new Error('Trip title aur destination dono likho');
  const db = database ?? (await getDb());
  const ins = await db
    .insert(trips)
    .values({
      workspaceId: input.workspaceId,
      title,
      destination,
      startDate: input.startDate.trim(),
      endDate: input.endDate?.trim() || null,
      budgetPaise: Math.max(0, Math.trunc(input.budgetPaise ?? 0)),
      notes: null,
      status: 'upcoming',
      createdAt: new Date().toISOString(),
    })
    .returning();
  const row = ins[0];
  if (!row) throw new Error('Trip save nahi ho paya');

  const items: TripItem[] = [];
  const packing = input.initialPacking ?? [];
  for (let i = 0; i < packing.length; i += 1) {
    const label = packing[i]?.trim();
    if (!label) continue;
    const itemIns = await db
      .insert(tripItems)
      .values({
        tripId: row.id,
        kind: 'packing',
        title: label,
        dayDate: null,
        done: false,
        documentId: null,
        sortOrder: i,
      })
      .returning();
    if (itemIns[0]) items.push(mapTripItem(itemIns[0]));
  }

  return { trip: mapTrip(row), items };
}

export async function addTripItemRecord(
  input: {
    tripId: number;
    kind: TripItemKind;
    title: string;
    dayDate?: string | null;
    documentId?: number | null;
  },
  database?: CrebharDatabase
): Promise<TripItem> {
  const title = input.title.trim();
  if (!title) throw new Error('Item title likho');
  const db = database ?? (await getDb());
  const ins = await db
    .insert(tripItems)
    .values({
      tripId: input.tripId,
      kind: input.kind,
      title,
      dayDate: input.dayDate?.trim() || null,
      done: false,
      documentId: input.documentId ?? null,
      sortOrder: 99,
    })
    .returning();
  if (!ins[0]) throw new Error('Trip item save nahi ho paya');
  return mapTripItem(ins[0]);
}

export async function updateTripItemRecord(
  itemId: number,
  patch: { done?: boolean; documentId?: number | null },
  database?: CrebharDatabase
): Promise<TripItem | null> {
  const db = database ?? (await getDb());
  const upd = await db
    .update(tripItems)
    .set({
      ...(patch.done !== undefined ? { done: patch.done } : {}),
      ...(patch.documentId !== undefined ? { documentId: patch.documentId } : {}),
    })
    .where(eq(tripItems.id, itemId))
    .returning();
  return upd[0] ? mapTripItem(upd[0]) : null;
}

export async function updateTripStatusRecord(
  tripId: number,
  status: TripStatus,
  database?: CrebharDatabase
): Promise<Trip | null> {
  const db = database ?? (await getDb());
  const upd = await db.update(trips).set({ status }).where(eq(trips.id, tripId)).returning();
  return upd[0] ? mapTrip(upd[0]) : null;
}

export async function deleteTripItemRecord(
  itemId: number,
  database?: CrebharDatabase
): Promise<boolean> {
  const db = database ?? (await getDb());
  const del = await db
    .delete(tripItems)
    .where(eq(tripItems.id, itemId))
    .returning({ id: tripItems.id });
  return del.length > 0;
}

export async function deleteTripRecord(
  tripId: number,
  database?: CrebharDatabase
): Promise<boolean> {
  const db = database ?? (await getDb());
  await db.delete(tripItems).where(eq(tripItems.tripId, tripId));
  const del = await db.delete(trips).where(eq(trips.id, tripId)).returning({ id: trips.id });
  return del.length > 0;
}
