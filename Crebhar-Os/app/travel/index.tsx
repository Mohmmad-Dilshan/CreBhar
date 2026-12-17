import { useRouter } from 'expo-router';
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  FileText,
  MapPin,
  Plane,
  Plus,
  Trash2,
  Wallet,
} from 'lucide-react-native';
import { useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { ScreenContainer } from '@/components/ScreenContainer';
import { WorkspaceSwitcher } from '@/components/WorkspaceSwitcher';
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
  const router = useRouter();

  const trips = useTravelStore((s) => s.trips);
  const items = useTravelStore((s) => s.items);
  const addTrip = useTravelStore((s) => s.addTrip);
  const addTripItem = useTravelStore((s) => s.addTripItem);
  const toggleTripItemDone = useTravelStore((s) => s.toggleTripItemDone);
  const linkTicketDocument = useTravelStore((s) => s.linkTicketDocument);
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

  const [itemTitleInputs, setItemTitleInputs] = useState<Record<number, string>>({});
  const [itemKindByTrip, setItemKindByTrip] = useState<Record<number, TripItemKind>>({});
  const [ticketDocTargetId, setTicketDocTargetId] = useState<number | null>(null);
  const [expenseTripId, setExpenseTripId] = useState<number | null>(null);
  const [expenseAmt, setExpenseAmt] = useState('');
  const [expenseNote, setExpenseNote] = useState('');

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
    return trips.filter((t) => allowed.has(t.workspaceId));
  }, [expandedIds, trips]);

  const handleCreateTrip = async () => {
    try {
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
    } catch (err) {
      Alert.alert('Trip', err instanceof Error ? err.message : 'Save nahi ho paya');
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
      Alert.alert('Account missing', 'Pehle Money screen me ek account banao.');
      return;
    }
    try {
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
    } catch (err) {
      Alert.alert('Trip Expense', err instanceof Error ? err.message : 'Save nahi ho paya');
    }
  };

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} accessibilityLabel="Back">
          <ArrowLeft size={20} color={colors.ink} />
        </Pressable>
        <View style={styles.flexOne}>
          <Text style={[styles.eyebrow, { color: colors.mute }]}>Trips, Packing &amp; Tickets</Text>
          <Text style={[styles.title, { color: colors.ink }]}>Travel</Text>
        </View>
        <Pressable
          onPress={() => {
            void triggerLightHaptic();
            setCreateOpen(true);
          }}
          style={[styles.addBtn, { backgroundColor: colors.accent }]}
        >
          <Plus size={18} color={colors.onAccent} />
          <Text style={[styles.btnText, { color: colors.onAccent }]}>Trip</Text>
        </Pressable>
      </View>

      <WorkspaceSwitcher />

      {scopedTrips.length === 0 ? (
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
          <Plane size={28} color={colors.accent} />
          <Text style={[styles.cardTitle, { color: colors.ink }]}>Plan Your Next Trip</Text>
          <Text style={[styles.body, { color: colors.mute }]}>
            Packing essentials, day-by-day itinerary, Vault ticket PDFs aur trip expenses sab ek
            saath manage karo.
          </Text>
        </View>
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
                  <Pressable onPress={() => void deleteTrip(trip.id)} hitSlop={8}>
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
                    onPress={() => setExpenseTripId(trip.id)}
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
                              Ticket/Doc: {linkedDoc.title}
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
                    </View>
                  );
                })}

                {/* Add Trip Item */}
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
                    style={[styles.inputInline, { color: colors.ink, borderColor: colors.line }]}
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

      {/* Create Trip Modal */}
      <Modal visible={createOpen} transparent animationType="slide">
        <View style={[styles.backdrop, { backgroundColor: colors.veil }]}>
          <View
            style={[styles.modalCard, { backgroundColor: colors.card, borderColor: colors.line }]}
          >
            <Text style={[styles.cardTitle, { color: colors.ink }]}>Naya Trip</Text>
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder="Trip name (e.g. Jaipur Conference)"
              placeholderTextColor={colors.mute}
              style={[styles.inputInline, { color: colors.ink, borderColor: colors.line }]}
            />
            <TextInput
              value={destination}
              onChangeText={setDestination}
              placeholder="Destination city"
              placeholderTextColor={colors.mute}
              style={[styles.inputInline, { color: colors.ink, borderColor: colors.line }]}
            />
            <TextInput
              value={startDate}
              onChangeText={setStartDate}
              placeholder="Start date YYYY-MM-DD"
              placeholderTextColor={colors.mute}
              style={[styles.inputInline, { color: colors.ink, borderColor: colors.line }]}
            />
            <TextInput
              value={budgetStr}
              onChangeText={setBudgetStr}
              keyboardType="numeric"
              placeholder="Budget ₹ (optional)"
              placeholderTextColor={colors.mute}
              style={[styles.inputInline, { color: colors.ink, borderColor: colors.line }]}
            />
            <View style={styles.rowBetween}>
              <Pressable onPress={() => setCreateOpen(false)} style={styles.backBtn}>
                <Text style={[styles.bodyStrong, { color: colors.mute }]}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={() => void handleCreateTrip()}
                style={[styles.addBtn, { backgroundColor: colors.accent }]}
              >
                <Text style={[styles.btnText, { color: colors.onAccent }]}>Create Trip</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Link Ticket Doc Modal */}
      <Modal visible={ticketDocTargetId !== null} transparent animationType="slide">
        <View style={[styles.backdrop, { backgroundColor: colors.veil }]}>
          <View
            style={[styles.modalCard, { backgroundColor: colors.card, borderColor: colors.line }]}
          >
            <Text style={[styles.cardTitle, { color: colors.ink }]}>
              Attach Ticket / ID from Vault
            </Text>
            <ScrollView style={styles.modalScroll} contentContainerStyle={styles.stackSm}>
              {documents.map((d) => (
                <Pressable
                  key={d.id}
                  onPress={() => {
                    if (ticketDocTargetId !== null) {
                      void linkTicketDocument(ticketDocTargetId, d.id);
                    }
                    setTicketDocTargetId(null);
                  }}
                  style={[styles.docOption, { borderColor: colors.line }]}
                >
                  <Text style={[styles.bodyStrong, { color: colors.ink }]}>{d.title}</Text>
                  <Text style={[styles.caption, { color: colors.mute }]}>{d.docType}</Text>
                </Pressable>
              ))}
            </ScrollView>
            <Pressable onPress={() => setTicketDocTargetId(null)} style={styles.backBtn}>
              <Text style={[styles.bodyStrong, { color: colors.mute }]}>Close</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* Trip Expense Modal */}
      <Modal visible={expenseTripId !== null} transparent animationType="slide">
        <View style={[styles.backdrop, { backgroundColor: colors.veil }]}>
          <View
            style={[styles.modalCard, { backgroundColor: colors.card, borderColor: colors.line }]}
          >
            <Text style={[styles.cardTitle, { color: colors.ink }]}>Add Trip Expense</Text>
            <TextInput
              value={expenseAmt}
              onChangeText={setExpenseAmt}
              keyboardType="decimal-pad"
              placeholder="Amount ₹"
              placeholderTextColor={colors.mute}
              style={[styles.inputInline, { color: colors.ink, borderColor: colors.line }]}
            />
            <TextInput
              value={expenseNote}
              onChangeText={setExpenseNote}
              placeholder="Note (Train ticket, cab, hotel)"
              placeholderTextColor={colors.mute}
              style={[styles.inputInline, { color: colors.ink, borderColor: colors.line }]}
            />
            <View style={styles.rowBetween}>
              <Pressable onPress={() => setExpenseTripId(null)} style={styles.backBtn}>
                <Text style={[styles.bodyStrong, { color: colors.mute }]}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={() => void handleLogTripExpense()}
                style={[styles.addBtn, { backgroundColor: colors.accent }]}
              >
                <Text style={[styles.btnText, { color: colors.onAccent }]}>Save</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  backBtn: {
    minWidth: 40,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flexOne: { flex: 1 },
  eyebrow: { ...typography.caption },
  title: { ...typography.largeTitle },
  addBtn: {
    minHeight: 40,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  btnText: { ...typography.bodyStrong },
  stack: { gap: spacing.md, marginBottom: spacing.xl },
  stackSm: { gap: spacing.xs },
  card: {
    borderRadius: radius.card,
    borderWidth: 1,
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
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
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
    paddingVertical: spacing.xs,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  inlineRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  inputInline: {
    flex: 1,
    minHeight: 40,
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    ...typography.body,
  },
  iconAddBtn: {
    width: 40,
    height: 40,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backdrop: { flex: 1, justifyContent: 'center', padding: spacing.lg },
  modalCard: {
    borderRadius: radius.card,
    borderWidth: 1,
    padding: spacing.lg,
    gap: spacing.sm,
    maxHeight: '80%',
  },
  modalScroll: { maxHeight: 300 },
  docOption: {
    borderWidth: 1,
    borderRadius: radius.sm,
    padding: spacing.md,
    gap: 2,
  },
});
