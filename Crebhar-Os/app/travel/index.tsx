import { useRouter } from 'expo-router';
import {
  CheckCircle2,
  Circle,
  FileText,
  MapPin,
  Plane,
  Plus,
  Shield,
  Trash2,
  Wallet,
} from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { ScreenContainer } from '@/components/ScreenContainer';
import { AppHeader, ConfirmSheet, EmptyState, FormSheet, InlineBanner } from '@/components/ui';
import { WorkspaceSwitcher } from '@/components/WorkspaceSwitcher';
import { useI18n } from '@/core/i18n';
import { radius, spacing, typography, useTheme } from '@/core/theme';
import { formatPaiseToInr, rupeesInputToPaise } from '@/core/utils/currency';
import { formatLocalDateKey } from '@/core/utils/date';
import { triggerLightHaptic } from '@/core/utils/haptics';
import { useMoneyStore } from '@/features/money';
import { summarizeTripReadiness, useTravelStore, type TripItemKind } from '@/features/travel';
import { useVaultStore } from '@/features/vault';
import { expandWorkspaceIds, useWorkspacesStore } from '@/features/workspaces';

export default function TravelScreen() {
  const { colors } = useTheme();
  const { t } = useI18n();
  const router = useRouter();

  const trips = useTravelStore((s) => s.trips);
  const items = useTravelStore((s) => s.items);
  const addTrip = useTravelStore((s) => s.addTrip);
  const addTripItem = useTravelStore((s) => s.addTripItem);
  const toggleTripItemDone = useTravelStore((s) => s.toggleTripItemDone);
  const linkTicketDocument = useTravelStore((s) => s.linkTicketDocument);
  const deleteTripItem = useTravelStore((s) => s.deleteTripItem);
  const cycleTripStatus = useTravelStore((s) => s.cycleTripStatus);
  const deleteTrip = useTravelStore((s) => s.deleteTrip);

  const accounts = useMoneyStore((s) => s.accounts);
  const transactions = useMoneyStore((s) => s.transactions);
  const addTransaction = useMoneyStore((s) => s.addTransaction);
  const documents = useVaultStore((s) => s.documents);
  const workspaces = useWorkspacesStore((s) => s.workspaces);
  const selectedWorkspaceId = useWorkspacesStore((s) => s.selectedWorkspaceId);

  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [destination, setDestination] = useState('');
  const [startDate, setStartDate] = useState(() => formatLocalDateKey(new Date()));
  const [budgetStr, setBudgetStr] = useState('');
  const [createError, setCreateError] = useState<string | null>(null);

  const [itemTitleInputs, setItemTitleInputs] = useState<Record<number, string>>({});
  const [itemKindByTrip, setItemKindByTrip] = useState<Record<number, TripItemKind>>({});
  const [ticketDocTargetId, setTicketDocTargetId] = useState<number | null>(null);
  const [expenseTripId, setExpenseTripId] = useState<number | null>(null);
  const [expenseAmt, setExpenseAmt] = useState('');
  const [expenseNote, setExpenseNote] = useState('');
  const [expenseError, setExpenseError] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ tone: 'success' | 'error' | 'info'; text: string } | null>(
    null
  );
  const [pendingDeleteTripId, setPendingDeleteTripId] = useState<number | null>(null);

  const expandedIds = useMemo(
    () => expandWorkspaceIds(selectedWorkspaceId, workspaces),
    [selectedWorkspaceId, workspaces]
  );

  const activeWriteWsId = useMemo(() => {
    if (selectedWorkspaceId !== null) return selectedWorkspaceId;
    return workspaces.find((w) => !w.archived)?.id ?? 1;
  }, [selectedWorkspaceId, workspaces]);

  const scopedTrips = useMemo(() => {
    if (!expandedIds) return trips;
    const allowed = new Set(expandedIds);
    return trips.filter((item) => allowed.has(item.workspaceId));
  }, [expandedIds, trips]);

  const handleCreateTrip = async () => {
    try {
      setCreateError(null);
      const budgetPaise = budgetStr.trim() ? rupeesInputToPaise(budgetStr) : 0;
      await addTrip({
        workspaceId: activeWriteWsId,
        title,
        destination,
        startDate,
        budgetPaise,
        withDefaultPacking: true,
      });
      setTitle('');
      setDestination('');
      setBudgetStr('');
      setCreateOpen(false);
      setBanner({ tone: 'success', text: 'Trip created with default packing list.' });
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : 'Could not create trip.');
    }
  };

  const handleAddTripItem = async (tripId: number) => {
    const text = (itemTitleInputs[tripId] ?? '').trim();
    if (!text) return;
    const kind = itemKindByTrip[tripId] ?? 'packing';
    await addTripItem({ tripId, kind, title: text });
    setItemTitleInputs((prev) => ({ ...prev, [tripId]: '' }));
  };

  const handleLogTripExpense = async () => {
    if (expenseTripId === null) return;
    const acc = accounts.find((a) => !a.archived);
    if (!acc) {
      setExpenseError('Create an account in Money first.');
      return;
    }
    try {
      setExpenseError(null);
      await addTransaction({
        workspaceId: activeWriteWsId,
        accountId: acc.id,
        kind: 'expense',
        amountPaise: rupeesInputToPaise(expenseAmt),
        date: formatLocalDateKey(new Date()),
        note: expenseNote.trim() || 'Trip expense',
        tripId: expenseTripId,
      });
      setExpenseAmt('');
      setExpenseNote('');
      setExpenseTripId(null);
      setBanner({ tone: 'success', text: 'Trip expense recorded.' });
    } catch (err) {
      setExpenseError(err instanceof Error ? err.message : 'Could not save expense.');
    }
  };

  return (
    <ScreenContainer>
      <AppHeader
        subtitle="Packing, Itinerary & Tickets"
        title={t('mod_travel_title')}
        backLabel={t('common_back')}
        rightSlot={
          <Pressable
            onPress={() => {
              void triggerLightHaptic();
              setCreateError(null);
              setCreateOpen(true);
            }}
            style={[styles.addBtn, { backgroundColor: colors.accent }]}
          >
            <Plus size={18} color={colors.onAccent} />
          </Pressable>
        }
      />

      <InlineBanner
        tone={banner?.tone}
        message={banner?.text ?? null}
        onDismiss={() => setBanner(null)}
      />

      <WorkspaceSwitcher />

      {scopedTrips.length === 0 ? (
        <EmptyState
          icon={<Plane size={26} color={colors.ok} />}
          title="Plan your next trip"
          description="Manage packing checklists, itineraries, Vault ticket PDFs, and trip expenses in one place."
          ctaLabel="New Trip"
          onCtaPress={() => {
            setCreateError(null);
            setCreateOpen(true);
          }}
        />
      ) : (
        <View style={styles.stack}>
          {scopedTrips.map((trip) => {
            const tripSpentPaise = transactions
              .filter((tx) => tx.tripId === trip.id && tx.kind === 'expense')
              .reduce((acc, tx) => acc + tx.amountPaise, 0);
            const summary = summarizeTripReadiness(trip, items, tripSpentPaise);
            const tripChecklist = items.filter((i) => i.tripId === trip.id);
            const addKind = itemKindByTrip[trip.id] ?? 'packing';

            return (
              <View
                key={trip.id}
                style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}
              >
                <View style={styles.rowBetween}>
                  <View style={styles.flexOne}>
                    <Text style={[styles.cardTitle, { color: colors.ink }]}>{trip.title}</Text>
                    <View style={styles.rowGap}>
                      <MapPin size={13} color={colors.mute} />
                      <Text style={[styles.caption, { color: colors.mute }]}>
                        {trip.destination} · {trip.startDate}
                      </Text>
                    </View>
                  </View>
                  <Pressable
                    onPress={() => void cycleTripStatus(trip.id)}
                    style={[styles.badgeChip, { borderColor: colors.line }]}
                  >
                    <Text style={[styles.captionStrong, { color: colors.accent }]}>
                      {trip.status.toUpperCase()}
                    </Text>
                  </Pressable>
                  <Pressable onPress={() => setPendingDeleteTripId(trip.id)} hitSlop={8}>
                    <Trash2 size={16} color={colors.bad} />
                  </Pressable>
                </View>

                <View style={styles.rowBetween}>
                  <Text style={[styles.caption, { color: colors.mute }]}>
                    Packed {summary.packingDone}/{summary.packingTotal} · Spent{' '}
                    {formatPaiseToInr(summary.spentPaise)}
                    {trip.budgetPaise > 0 ? ` / ${formatPaiseToInr(trip.budgetPaise)}` : ''}
                  </Text>
                  <Pressable
                    onPress={() => {
                      setExpenseError(null);
                      setExpenseTripId(trip.id);
                    }}
                    style={[styles.smallBtn, { backgroundColor: colors.accentTint }]}
                  >
                    <Wallet size={13} color={colors.accent} />
                    <Text style={[styles.captionStrong, { color: colors.accent }]}>+ Expense</Text>
                  </Pressable>
                </View>

                {tripChecklist.map((it) => {
                  const linkedDoc = it.documentId
                    ? documents.find((d) => d.id === it.documentId)
                    : null;
                  return (
                    <View key={it.id} style={[styles.itemRow, { borderColor: colors.line }]}>
                      <Pressable
                        onPress={() => void toggleTripItemDone(it.id)}
                        style={[styles.rowGap, styles.flexOne]}
                      >
                        {it.done ? (
                          <CheckCircle2 size={18} color={colors.ok} />
                        ) : (
                          <Circle size={18} color={colors.mute} />
                        )}
                        <View style={styles.flexOne}>
                          <Text
                            style={[
                              styles.body,
                              {
                                color: it.done ? colors.mute : colors.ink,
                                textDecorationLine: it.done ? 'line-through' : 'none',
                              },
                            ]}
                          >
                            [{it.kind}] {it.title}
                          </Text>
                          {linkedDoc ? (
                            <Text style={[styles.caption, { color: colors.ok }]}>
                              Doc: {linkedDoc.title}
                            </Text>
                          ) : null}
                        </View>
                      </Pressable>
                      {it.kind === 'ticket' ? (
                        <Pressable
                          onPress={() => setTicketDocTargetId(it.id)}
                          style={[styles.badgeChip, { borderColor: colors.line }]}
                        >
                          <FileText size={13} color={colors.accent} />
                          <Text style={[styles.captionStrong, { color: colors.accent }]}>
                            {linkedDoc ? 'Linked' : 'Vault'}
                          </Text>
                        </Pressable>
                      ) : null}
                      <Pressable onPress={() => void deleteTripItem(it.id)} hitSlop={8}>
                        <Trash2 size={14} color={colors.mute} />
                      </Pressable>
                    </View>
                  );
                })}

                <View style={styles.rowGapWrap}>
                  {(['packing', 'itinerary', 'ticket'] as const).map((k) => (
                    <Pressable
                      key={k}
                      onPress={() => setItemKindByTrip((p) => ({ ...p, [trip.id]: k }))}
                      style={[
                        styles.badgeChip,
                        {
                          backgroundColor: addKind === k ? colors.accent : colors.bg,
                          borderColor: colors.line,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.captionStrong,
                          { color: addKind === k ? colors.onAccent : colors.ink },
                        ]}
                      >
                        {k}
                      </Text>
                    </Pressable>
                  ))}
                </View>
                <View style={styles.inlineRow}>
                  <TextInput
                    value={itemTitleInputs[trip.id] ?? ''}
                    onChangeText={(txt) =>
                      setItemTitleInputs((prev) => ({ ...prev, [trip.id]: txt }))
                    }
                    placeholder={`Add ${addKind} item...`}
                    placeholderTextColor={colors.mute}
                    returnKeyType="done"
                    onSubmitEditing={() => void handleAddTripItem(trip.id)}
                    style={[
                      styles.inputInline,
                      { color: colors.ink, borderColor: colors.line, backgroundColor: colors.bg },
                    ]}
                  />
                  <Pressable
                    onPress={() => void handleAddTripItem(trip.id)}
                    style={[styles.iconAddBtn, { backgroundColor: colors.accentTint }]}
                  >
                    <Plus size={16} color={colors.accent} />
                  </Pressable>
                </View>
              </View>
            );
          })}
        </View>
      )}

      <FormSheet
        visible={createOpen}
        title="New Trip"
        onClose={() => setCreateOpen(false)}
        errorText={createError}
        onPrimaryPress={() => void handleCreateTrip()}
      >
        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder="Trip name (e.g. Jaipur Conference)"
          placeholderTextColor={colors.mute}
          style={[
            styles.inputInline,
            { color: colors.ink, borderColor: colors.line, backgroundColor: colors.bg },
          ]}
        />
        <TextInput
          value={destination}
          onChangeText={setDestination}
          placeholder="Destination city"
          placeholderTextColor={colors.mute}
          style={[
            styles.inputInline,
            { color: colors.ink, borderColor: colors.line, backgroundColor: colors.bg },
          ]}
        />
        <TextInput
          value={startDate}
          onChangeText={setStartDate}
          placeholder="Start date YYYY-MM-DD"
          placeholderTextColor={colors.mute}
          style={[
            styles.inputInline,
            { color: colors.ink, borderColor: colors.line, backgroundColor: colors.bg },
          ]}
        />
        <TextInput
          value={budgetStr}
          onChangeText={setBudgetStr}
          keyboardType="numeric"
          placeholder="Budget ₹ (optional)"
          placeholderTextColor={colors.mute}
          style={[
            styles.inputInline,
            { color: colors.ink, borderColor: colors.line, backgroundColor: colors.bg },
          ]}
        />
      </FormSheet>

      <FormSheet
        visible={ticketDocTargetId !== null}
        title="Attach Ticket from Vault"
        onClose={() => setTicketDocTargetId(null)}
        cancelLabel={t('common_close')}
      >
        <Pressable
          onPress={() => {
            if (ticketDocTargetId !== null) void linkTicketDocument(ticketDocTargetId, null);
            setTicketDocTargetId(null);
          }}
          style={[styles.docOption, { borderColor: colors.line, backgroundColor: colors.bg }]}
        >
          <Text style={[styles.bodyStrong, { color: colors.mute }]}>Unlink Document</Text>
        </Pressable>
        {documents.length === 0 ? (
          <EmptyState
            icon={<Shield size={24} color={colors.accent} />}
            title="Vault is empty"
            description="Upload your ticket or ID in Document Vault first, then attach it here."
            ctaLabel="Open Vault"
            onCtaPress={() => {
              setTicketDocTargetId(null);
              router.push('/vault');
            }}
          />
        ) : (
          documents.map((d) => (
            <Pressable
              key={d.id}
              onPress={() => {
                if (ticketDocTargetId !== null) void linkTicketDocument(ticketDocTargetId, d.id);
                setTicketDocTargetId(null);
              }}
              style={[styles.docOption, { borderColor: colors.line, backgroundColor: colors.bg }]}
            >
              <Text style={[styles.bodyStrong, { color: colors.ink }]}>{d.title}</Text>
              <Text style={[styles.caption, { color: colors.mute }]}>{d.docType}</Text>
            </Pressable>
          ))
        )}
      </FormSheet>

      <FormSheet
        visible={expenseTripId !== null}
        title="Add Trip Expense"
        onClose={() => setExpenseTripId(null)}
        errorText={expenseError}
        onPrimaryPress={() => void handleLogTripExpense()}
      >
        <TextInput
          value={expenseAmt}
          onChangeText={setExpenseAmt}
          keyboardType="decimal-pad"
          placeholder="Amount ₹"
          placeholderTextColor={colors.mute}
          style={[
            styles.inputInline,
            { color: colors.ink, borderColor: colors.line, backgroundColor: colors.bg },
          ]}
        />
        <TextInput
          value={expenseNote}
          onChangeText={setExpenseNote}
          placeholder="Note (Train ticket, cab, hotel)"
          placeholderTextColor={colors.mute}
          style={[
            styles.inputInline,
            { color: colors.ink, borderColor: colors.line, backgroundColor: colors.bg },
          ]}
        />
      </FormSheet>

      <ConfirmSheet
        visible={pendingDeleteTripId !== null}
        title={t('common_delete_title')}
        message="This trip and all its packing/itinerary items will be removed."
        onCancel={() => setPendingDeleteTripId(null)}
        onConfirm={() => {
          if (pendingDeleteTripId !== null) void deleteTrip(pendingDeleteTripId);
          setPendingDeleteTripId(null);
        }}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  flexOne: { flex: 1 },
  addBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stack: { gap: spacing.sm, marginBottom: spacing.xl },
  card: {
    borderRadius: radius.card,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  cardTitle: { ...typography.title2 },
  body: { ...typography.body },
  bodyStrong: { ...typography.bodyStrong },
  caption: { ...typography.caption },
  captionStrong: { ...typography.caption, fontWeight: '600' },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  rowGap: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  rowGapWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  badgeChip: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 5,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  smallBtn: {
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingVertical: spacing.xs + 2,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  inlineRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  inputInline: {
    flex: 1,
    minHeight: 42,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    ...typography.body,
  },
  iconAddBtn: {
    width: 42,
    height: 42,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  docOption: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.sm,
    padding: spacing.md,
    gap: 2,
  },
});
