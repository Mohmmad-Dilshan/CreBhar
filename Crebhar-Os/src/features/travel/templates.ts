import type { Trip, TripItem } from './types';

export const DEFAULT_PACKING_ESSENTIALS = [
  'Government Photo ID / Passport',
  'Tickets & Boarding Pass',
  'Phone Charger & Power Bank',
  'Cash + UPI Backup Card',
  'Medications & Basic First Aid',
  'Clothes & Toiletries',
] as const;

export function summarizeTripReadiness(
  trip: Trip,
  items: readonly TripItem[],
  tripSpentPaise: number
): {
  packingDone: number;
  packingTotal: number;
  itineraryCount: number;
  linkedTicketsCount: number;
  spentPaise: number;
  remainingBudgetPaise: number;
  overBudget: boolean;
} {
  const mine = items.filter((i) => i.tripId === trip.id);
  const packing = mine.filter((i) => i.kind === 'packing');
  const itinerary = mine.filter((i) => i.kind === 'itinerary');
  const tickets = mine.filter((i) => i.kind === 'ticket' || i.documentId !== null);
  const remainingBudgetPaise = trip.budgetPaise - tripSpentPaise;

  return {
    packingDone: packing.filter((p) => p.done).length,
    packingTotal: packing.length,
    itineraryCount: itinerary.length,
    linkedTicketsCount: tickets.length,
    spentPaise: tripSpentPaise,
    remainingBudgetPaise,
    overBudget: trip.budgetPaise > 0 && tripSpentPaise > trip.budgetPaise,
  };
}
