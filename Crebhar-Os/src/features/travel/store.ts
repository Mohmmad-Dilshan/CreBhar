import { create } from 'zustand';

import {
  addTripItemRecord,
  createTripWithItemsRecord,
  deleteTripItemRecord,
  deleteTripRecord,
  listTripsData,
  updateTripItemRecord,
  updateTripStatusRecord,
} from './repository';
import { DEFAULT_PACKING_ESSENTIALS } from './templates';
import type { Trip, TripItem, TripItemKind, TripStatus } from './types';

const STATUS_CYCLE: TripStatus[] = ['upcoming', 'ongoing', 'done'];

interface TravelState {
  trips: Trip[];
  items: TripItem[];
  hydrated: boolean;

  hydrate: () => Promise<void>;
  addTrip: (input: {
    workspaceId: number;
    title: string;
    destination: string;
    startDate: string;
    endDate?: string | null;
    budgetPaise?: number;
    withDefaultPacking?: boolean;
  }) => Promise<Trip>;
  addTripItem: (input: {
    tripId: number;
    kind: TripItemKind;
    title: string;
    dayDate?: string | null;
    documentId?: number | null;
  }) => Promise<TripItem>;
  toggleTripItemDone: (itemId: number) => Promise<void>;
  linkTicketDocument: (itemId: number, documentId: number | null) => Promise<void>;
  cycleTripStatus: (tripId: number) => Promise<void>;
  deleteTripItem: (itemId: number) => Promise<void>;
  deleteTrip: (tripId: number) => Promise<void>;
}

export const useTravelStore = create<TravelState>((set, get) => ({
  trips: [],
  items: [],
  hydrated: false,

  hydrate: async () => {
    const data = await listTripsData();
    set({ ...data, hydrated: true });
  },

  addTrip: async (input) => {
    const { trip, items } = await createTripWithItemsRecord({
      ...input,
      initialPacking: input.withDefaultPacking !== false ? DEFAULT_PACKING_ESSENTIALS : [],
    });
    set((s) => ({
      trips: [trip, ...s.trips],
      items: [...s.items, ...items],
    }));
    return trip;
  },

  addTripItem: async (input) => {
    const created = await addTripItemRecord(input);
    set((s) => ({ items: [...s.items, created] }));
    return created;
  },

  toggleTripItemDone: async (itemId) => {
    const existing = get().items.find((i) => i.id === itemId);
    if (!existing) return;
    const upd = await updateTripItemRecord(itemId, { done: !existing.done });
    if (upd) {
      set((s) => ({ items: s.items.map((i) => (i.id === itemId ? upd : i)) }));
    }
  },

  linkTicketDocument: async (itemId, documentId) => {
    const upd = await updateTripItemRecord(itemId, { documentId });
    if (upd) {
      set((s) => ({ items: s.items.map((i) => (i.id === itemId ? upd : i)) }));
    }
  },

  cycleTripStatus: async (tripId) => {
    const existing = get().trips.find((t) => t.id === tripId);
    if (!existing) return;
    const next = STATUS_CYCLE[(STATUS_CYCLE.indexOf(existing.status) + 1) % STATUS_CYCLE.length]!;
    const upd = await updateTripStatusRecord(tripId, next);
    if (upd) {
      set((s) => ({ trips: s.trips.map((t) => (t.id === tripId ? upd : t)) }));
    }
  },

  deleteTripItem: async (itemId) => {
    const ok = await deleteTripItemRecord(itemId);
    if (ok) set((s) => ({ items: s.items.filter((i) => i.id !== itemId) }));
  },

  deleteTrip: async (tripId) => {
    const ok = await deleteTripRecord(tripId);
    if (ok) {
      set((s) => ({
        trips: s.trips.filter((t) => t.id !== tripId),
        items: s.items.filter((i) => i.tripId !== tripId),
      }));
    }
  },
}));
