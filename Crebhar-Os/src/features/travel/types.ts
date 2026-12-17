export type TripStatus = 'upcoming' | 'ongoing' | 'done';

export type TripItemKind = 'packing' | 'itinerary' | 'ticket';

export interface Trip {
  id: number;
  workspaceId: number;
  title: string;
  destination: string;
  startDate: string; // YYYY-MM-DD
  endDate: string | null;
  budgetPaise: number;
  notes: string | null;
  status: TripStatus;
  createdAt: string;
}

export interface TripItem {
  id: number;
  tripId: number;
  kind: TripItemKind;
  title: string;
  dayDate: string | null;
  done: boolean;
  documentId: number | null;
  sortOrder: number;
}
