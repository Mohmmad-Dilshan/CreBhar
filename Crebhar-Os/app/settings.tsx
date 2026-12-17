import Constants from 'expo-constants';
import * as DocumentPicker from 'expo-document-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import {
  AlarmClock,
  BatteryCharging,
  BellRing,
  BookOpen,
  Check,
  ChevronLeft,
  Download,
  FileSpreadsheet,
  Lock,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Alert, Modal, Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';

import { BrandLogo } from '@/components/BrandLogo';
import { ScreenContainer } from '@/components/ScreenContainer';
import {
  exportAndShareEncryptedBackup,
  exportSnapshotJsonAndShare,
  exportTasksCsvAndShare,
  isBackupOverdue,
  restoreEncryptedBackupFromFile,
} from '@/core/backup';
import {
  DEFAULT_QUIET_HOURS,
  loadQuietHoursConfig,
  saveQuietHoursConfig,
  type QuietHoursConfig,
} from '@/core/briefs';
import {
  ERASE_CONFIRMATION_PHRASE,
  eraseAllCrebharData,
  isValidEraseConfirmation,
} from '@/core/security/eraseAllData';
import { OPTIONAL_MODULE_META, useModuleTogglesStore } from '@/core/storage/moduleToggles';
import { loadLastBackupAt } from '@/core/storage/preferences';
import { radius, spacing, THEME_LABELS, THEME_MODES, typography, useTheme } from '@/core/theme';
import { triggerLightHaptic, triggerSelectionHaptic } from '@/core/utils/haptics';
import { useAgentStore } from '@/features/agent';
import { useChecklistsStore } from '@/features/checklists';
import { useFocusStore } from '@/features/focus';
import { useGoalsStore } from '@/features/goals';
import { useHabitsStore } from '@/features/habits';
import { useHomeStore } from '@/features/home';
import { useIdeasStore } from '@/features/ideas';
import { useMoneyStore } from '@/features/money';
import { useNotesStore } from '@/features/notes';
import { usePlannerStore } from '@/features/planner';
import { useProfileStore } from '@/features/profile';
import { useRemindersStore } from '@/features/reminders';
import { useStudyStore } from '@/features/study';
import { useTasksStore } from '@/features/tasks';
import { useTravelStore } from '@/features/travel';
import { useVaultStore } from '@/features/vault';
import { useWorkStore } from '@/features/work';
import { useWorkspacesStore } from '@/features/workspaces';

export default function SettingsScreen() {
  const { mode, colors, setMode } = useTheme();
  const router = useRouter();

  const permissionStatus = useRemindersStore((s) => s.permissionStatus);
  const openPermissionModal = useRemindersStore((s) => s.openPermissionModal);
  const openBatteryGuide = useRemindersStore((s) => s.openBatteryGuide);
  const triggerTestNotification = useRemindersStore((s) => s.triggerTestNotification);
  const rescheduleAlarms = useTasksStore((s) => s.rescheduleAlarms);
  const hydrateTasks = useTasksStore((s) => s.hydrate);
  const showToast = useTasksStore((s) => s.showToast);
  const hydrateProfile = useProfileStore((s) => s.hydrate);
  const hydrateVault = useVaultStore((s) => s.hydrate);
  const hydrateWorkspaces = useWorkspacesStore((s) => s.hydrate);
  const hydrateMoney = useMoneyStore((s) => s.hydrate);
  const hydratePlanner = usePlannerStore((s) => s.hydrate);
  const hydrateGoals = useGoalsStore((s) => s.hydrate);
  const hydrateIdeas = useIdeasStore((s) => s.hydrate);
  const hydrateNotes = useNotesStore((s) => s.hydrate);
  const hydrateChecklists = useChecklistsStore((s) => s.hydrate);
  const hydrateFocus = useFocusStore((s) => s.hydrate);
  const hydrateHabits = useHabitsStore((s) => s.hydrate);
  const hydrateStudy = useStudyStore((s) => s.hydrate);
  const hydrateWork = useWorkStore((s) => s.hydrate);
  const hydrateTravel = useTravelStore((s) => s.hydrate);
  const hydrateHome = useHomeStore((s) => s.hydrate);
  const hydrateAgent = useAgentStore((s) => s.hydrate);
  const moduleToggles = useModuleTogglesStore((s) => s.toggles);
  const setModuleEnabled = useModuleTogglesStore((s) => s.setModuleEnabled);
  const resetModuleToggles = useModuleTogglesStore((s) => s.resetAll);

  const [lastBackupAt, setLastBackupAt] = useState<string | null>(null);
  const [backupModalMode, setBackupModalMode] = useState<'export' | 'restore' | null>(null);
  const [pickedRestoreUri, setPickedRestoreUri] = useState<string | null>(null);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [backupError, setBackupError] = useState<string | null>(null);
  const [backupBusy, setBackupBusy] = useState(false);
  const [restoreGuideOpen, setRestoreGuideOpen] = useState(false);
  const [eraseModalOpen, setEraseModalOpen] = useState(false);
  const [erasePhrase, setErasePhrase] = useState('');
  const [eraseBusy, setEraseBusy] = useState(false);
  const [quietHours, setQuietHours] = useState<QuietHoursConfig>(DEFAULT_QUIET_HOURS);

  const rehydrateAllStores = async () => {
    await Promise.all([
      hydrateTasks(),
      hydrateProfile(),
      hydrateVault(),
      hydrateWorkspaces(),
      hydrateMoney(),
      hydratePlanner(),
      hydrateGoals(),
      hydrateIdeas(),
      hydrateNotes(),
      hydrateChecklists(),
      hydrateFocus(),
      hydrateHabits(),
      hydrateStudy(),
      hydrateWork(),
      hydrateTravel(),
      hydrateHome(),
      hydrateAgent(),
    ]);
  };

  useEffect(() => {
    void loadLastBackupAt().then(setLastBackupAt);
    void loadQuietHoursConfig().then(setQuietHours);
  }, []);

  const backupDue = isBackupOverdue(lastBackupAt);
  const backupSubLabel = lastBackupAt
    ? `Aakhri backup: ${lastBackupAt.slice(0, 10)}${backupDue ? ' (30 din ho gaye — naya lo!)' : ''}`
    : 'Abhi tak backup nahi liya — har 30 din me backup zaroori hai';

  const permLabel =
    permissionStatus === 'granted'
      ? 'Allowed'
      : permissionStatus === 'denied'
        ? 'Blocked — Settings me ON karo'
        : 'Allow nahi hui';

  const closeBackupModal = () => {
    setBackupModalMode(null);
    setPickedRestoreUri(null);
    setPassword('');
    setConfirmPassword('');
    setBackupError(null);
  };

  const handleStartRestore = async () => {
    const picked = await DocumentPicker.getDocumentAsync({
      type: ['application/zip', 'application/octet-stream', '*/*'],
      copyToCacheDirectory: true,
    });
    if (picked.canceled || !picked.assets[0]?.uri) return;
    setPickedRestoreUri(picked.assets[0].uri);
    setBackupError(null);
    setBackupModalMode('restore');
  };

  const handleRunBackupAction = async () => {
    if (backupBusy) return;
    setBackupError(null);

    if (backupModalMode === 'export') {
      if (password.trim().length < 6) {
        setBackupError('Kam se kam 6 characters ka strong password daalo');
        return;
      }
      if (password.trim() !== confirmPassword.trim()) {
        setBackupError('Dono passwords match nahi ho rahe');
        return;
      }
      setBackupBusy(true);
      try {
        await exportAndShareEncryptedBackup(password);
        const nowIso = new Date().toISOString();
        setLastBackupAt(nowIso);
        void triggerLightHaptic();
        closeBackupModal();
        showToast('Encrypted backup ZIP taiyaar ho gaya');
      } catch (err) {
        setBackupError(err instanceof Error ? err.message : 'Backup export fail ho gaya');
      } finally {
        setBackupBusy(false);
      }
      return;
    }

    if (backupModalMode === 'restore' && pickedRestoreUri) {
      if (password.trim().length < 6) {
        setBackupError('Backup password daalo');
        return;
      }
      setBackupBusy(true);
      try {
        const res = await restoreEncryptedBackupFromFile(pickedRestoreUri, password);
        await rehydrateAllStores();
        void triggerLightHaptic();
        closeBackupModal();
        showToast(`Restore done: ${res.tasksCount} tasks, ${res.docsCount} docs`);
      } catch (err) {
        setBackupError(err instanceof Error ? err.message : 'Restore fail ho gaya');
      } finally {
        setBackupBusy(false);
      }
    }
  };

  return (
    <ScreenContainer bottomInsetSpace={48}>
      <Pressable
        onPress={() => router.back()}
        accessibilityRole="button"
        style={({ pressed }) => [styles.backRow, { opacity: pressed ? 0.7 : 1 }]}
      >
        <ChevronLeft size={20} color={colors.accent} />
        <Text style={[styles.backText, { color: colors.accent }]}>More</Text>
      </Pressable>

      <Text style={[styles.title, { color: colors.ink }]}>Settings</Text>

      <View style={[styles.brandCard, { backgroundColor: colors.card, borderColor: colors.line }]}>
        <BrandLogo size={56} />
        <View style={styles.brandInfo}>
          <Text style={[styles.brandTitle, { color: colors.ink }]}>Crebhar Life OS</Text>
          <Text style={[styles.brandMeta, { color: colors.mute }]}>
            Version {Constants.expoConfig?.version ?? '0.6.0'} · Local-first Android build
          </Text>
        </View>
      </View>

      <Text style={[styles.sectionTitle, { color: colors.mute }]}>Backup &amp; Export</Text>
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
        <Pressable
          onPress={() => {
            setBackupError(null);
            setBackupModalMode('export');
          }}
          style={styles.actionRow}
        >
          <Download size={18} color={backupDue ? colors.sun : colors.ok} />
          <View style={styles.themeText}>
            <Text style={[styles.rowTitle, { color: colors.ink }]}>
              Encrypted Backup Export (ZIP)
            </Text>
            <Text style={[styles.rowSub, { color: backupDue ? colors.sun : colors.mute }]}>
              {backupSubLabel}
            </Text>
          </View>
        </Pressable>

        <Pressable
          onPress={() => void handleStartRestore()}
          style={[
            styles.actionRow,
            { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
          ]}
        >
          <Upload size={18} color={colors.accent} />
          <View style={styles.themeText}>
            <Text style={[styles.rowTitle, { color: colors.ink }]}>Restore from Encrypted ZIP</Text>
            <Text style={[styles.rowSub, { color: colors.mute }]}>
              Naye phone par backup file aur password se restore karo
            </Text>
          </View>
        </Pressable>

        <Pressable
          onPress={() => {
            void exportTasksCsvAndShare()
              .then(() => showToast('Tasks CSV export ready'))
              .catch(() => showToast('CSV export fail ho gaya'));
          }}
          style={[
            styles.actionRow,
            { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
          ]}
        >
          <FileSpreadsheet size={18} color={colors.ok} />
          <View style={styles.themeText}>
            <Text style={[styles.rowTitle, { color: colors.ink }]}>Export Tasks CSV</Text>
            <Text style={[styles.rowSub, { color: colors.mute }]}>
              Excel / Sheets ke liye clean CSV table
            </Text>
          </View>
        </Pressable>

        <Pressable
          onPress={() => {
            void exportSnapshotJsonAndShare()
              .then(() => showToast('JSON snapshot export ready'))
              .catch(() => showToast('JSON export fail ho gaya'));
          }}
          style={[
            styles.actionRow,
            { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
          ]}
        >
          <FileSpreadsheet size={18} color={colors.mute} />
          <View style={styles.themeText}>
            <Text style={[styles.rowTitle, { color: colors.ink }]}>Export Metadata JSON</Text>
            <Text style={[styles.rowSub, { color: colors.mute }]}>
              Local SQLite data ka clean JSON snapshot
            </Text>
          </View>
        </Pressable>

        <Pressable
          onPress={() => setRestoreGuideOpen(true)}
          style={[
            styles.actionRow,
            { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
          ]}
        >
          <BookOpen size={18} color={colors.accent} />
          <View style={styles.themeText}>
            <Text style={[styles.rowTitle, { color: colors.ink }]}>Step-by-Step Restore Guide</Text>
            <Text style={[styles.rowSub, { color: colors.mute }]}>
              Naye phone par safely transfer aur restore karne ke steps
            </Text>
          </View>
        </Pressable>
      </View>

      <Text style={[styles.sectionTitle, { color: colors.mute }]}>Life OS Modules</Text>
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
        {OPTIONAL_MODULE_META.map((mod, idx) => (
          <View
            key={mod.id}
            style={[
              styles.themeRow,
              idx > 0
                ? { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line }
                : null,
            ]}
          >
            <View style={styles.themeText}>
              <Text style={[styles.rowTitle, { color: colors.ink }]}>{mod.label}</Text>
              <Text style={[styles.rowSub, { color: colors.mute }]}>{mod.description}</Text>
            </View>
            <Switch
              value={moduleToggles[mod.id]}
              onValueChange={(val) => {
                void triggerSelectionHaptic();
                void setModuleEnabled(mod.id, val);
              }}
            />
          </View>
        ))}
      </View>

      <Text style={[styles.sectionTitle, { color: colors.mute }]}>Reminders &amp; Alarm</Text>
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
        <Pressable
          onPress={() => {
            void triggerSelectionHaptic();
            openPermissionModal();
          }}
          style={styles.actionRow}
        >
          <BellRing size={18} color={permissionStatus === 'granted' ? colors.ok : colors.sun} />
          <View style={styles.themeText}>
            <Text style={[styles.rowTitle, { color: colors.ink }]}>Notification Permission</Text>
            <Text style={[styles.rowSub, { color: colors.mute }]}>{permLabel}</Text>
          </View>
        </Pressable>

        <Pressable
          onPress={() => {
            void triggerSelectionHaptic();
            openBatteryGuide();
          }}
          style={[
            styles.actionRow,
            { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
          ]}
        >
          <BatteryCharging size={18} color={colors.accent} />
          <View style={styles.themeText}>
            <Text style={[styles.rowTitle, { color: colors.ink }]}>
              Exact Alarm &amp; Battery Guide
            </Text>
            <Text style={[styles.rowSub, { color: colors.mute }]}>
              Lock screen aur silent mode par alarm reliable rakhne ke tips
            </Text>
          </View>
        </Pressable>

        <Pressable
          onPress={() => {
            void triggerLightHaptic();
            void triggerTestNotification().then((ok) => {
              showToast(
                ok ? '5 sec me test alarm aayega' : 'Pehle notification permission allow karo'
              );
            });
          }}
          style={[
            styles.actionRow,
            { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
          ]}
        >
          <AlarmClock size={18} color={colors.sun} />
          <View style={styles.themeText}>
            <Text style={[styles.rowTitle, { color: colors.ink }]}>Test Alarm (5 sec)</Text>
            <Text style={[styles.rowSub, { color: colors.mute }]}>
              Phone lock karke check karo ki alarm bajta hai
            </Text>
          </View>
        </Pressable>

        <Pressable
          onPress={() => {
            void triggerLightHaptic();
            void rescheduleAlarms();
          }}
          style={[
            styles.actionRow,
            { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
          ]}
        >
          <RefreshCw size={18} color={colors.accent} />
          <View style={styles.themeText}>
            <Text style={[styles.rowTitle, { color: colors.ink }]}>Sab Alarms Reschedule Karo</Text>
            <Text style={[styles.rowSub, { color: colors.mute }]}>
              SQLite tasks ke saath system alarms sync karo
            </Text>
          </View>
        </Pressable>

        <View
          style={[
            styles.themeRow,
            { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
          ]}
        >
          <View style={styles.themeText}>
            <Text style={[styles.rowTitle, { color: colors.ink }]}>Quiet Hours (10 PM – 7 AM)</Text>
            <Text style={[styles.rowSub, { color: colors.mute }]}>
              Raat ko Daily Brief nudges aur non-critical prompts mute rakho
            </Text>
          </View>
          <Switch
            value={quietHours.enabled}
            onValueChange={(enabled) => {
              const next: QuietHoursConfig = { ...quietHours, enabled };
              setQuietHours(next);
              void saveQuietHoursConfig(next);
            }}
          />
        </View>
      </View>

      <Text style={[styles.sectionTitle, { color: colors.mute }]}>Theme (4 choices)</Text>
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
        {THEME_MODES.map((item, idx) => {
          const selected = item === mode;
          const info = THEME_LABELS[item];
          return (
            <Pressable
              key={item}
              onPress={() => {
                void triggerSelectionHaptic();
                setMode(item);
              }}
              style={[
                styles.themeRow,
                idx > 0
                  ? { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line }
                  : null,
              ]}
            >
              <View style={styles.themeText}>
                <Text style={[styles.rowTitle, { color: colors.ink }]}>{info.title}</Text>
                <Text style={[styles.rowSub, { color: colors.mute }]}>{info.subtitle}</Text>
              </View>
              {selected ? <Check size={18} color={colors.accent} strokeWidth={2.4} /> : null}
            </Pressable>
          );
        })}
      </View>

      <Text style={[styles.sectionTitle, { color: colors.mute }]}>Security &amp; Architecture</Text>
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
        <View style={styles.infoRow}>
          <ShieldCheck size={18} color={colors.ok} />
          <Text style={[styles.rowTitle, { color: colors.ink }]}>
            Offline SQLite + AES-GCM Backup (Live)
          </Text>
        </View>
        <View
          style={[
            styles.infoRow,
            { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
          ]}
        >
          <Lock size={18} color={colors.accent} />
          <Text style={[styles.rowTitle, { color: colors.ink }]}>
            Biometric Vault Lock + FLAG_SECURE (Live)
          </Text>
        </View>
        <Pressable
          onPress={() => {
            Alert.alert(
              'Step 1 of 2: Erase All Data?',
              'Saare tasks, money entries, goals, notes, vault documents aur PIN permanently delete ho jayenge. Pehle backup le liya hai na?',
              [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Continue to Step 2',
                  style: 'destructive',
                  onPress: () => {
                    setErasePhrase('');
                    setEraseModalOpen(true);
                  },
                },
              ]
            );
          }}
          style={[
            styles.actionRow,
            { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
          ]}
        >
          <Trash2 size={18} color={colors.bad} />
          <View style={styles.themeText}>
            <Text style={[styles.rowTitle, { color: colors.bad }]}>Erase All Local Data</Text>
            <Text style={[styles.rowSub, { color: colors.mute }]}>
              Double-confirm wipe: SQLite + private files + PIN + alarms
            </Text>
          </View>
        </Pressable>
      </View>

      {/* Restore Guide Modal */}
      <Modal
        visible={restoreGuideOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setRestoreGuideOpen(false)}
      >
        <View style={[styles.modalBackdrop, { backgroundColor: colors.veil }]}>
          <View
            style={[styles.modalCard, { backgroundColor: colors.card, borderColor: colors.line }]}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.ink }]}>Restore Guide</Text>
              <Pressable onPress={() => setRestoreGuideOpen(false)}>
                <X size={20} color={colors.ink} />
              </Pressable>
            </View>
            <Text style={[styles.rowSub, { color: colors.ink, lineHeight: 20 }]}>
              1. Purane phone me Settings {'→'} Encrypted Backup Export dabake strong password set
              karo aur .zip save karo.{'\n'}
              2. Naye phone par Crebhar APK install karke Settings {'→'} Restore from Encrypted ZIP
              chuno.{'\n'}
              3. Backup .zip select karke wahi password daalo.{'\n'}
              4. Restore hote hi Vault documents, Money accounts aur Tasks dobara dikh jayenge —
              phir Sab Alarms Reschedule Karo dabao!
            </Text>
          </View>
        </View>
      </Modal>

      {/* Step 2 Erase Confirmation Modal */}
      <Modal
        visible={eraseModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setEraseModalOpen(false)}
      >
        <View style={[styles.modalBackdrop, { backgroundColor: colors.veil }]}>
          <View
            style={[styles.modalCard, { backgroundColor: colors.card, borderColor: colors.bad }]}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.bad }]}>
                Step 2: Type {ERASE_CONFIRMATION_PHRASE}
              </Text>
              <Pressable onPress={() => setEraseModalOpen(false)}>
                <X size={20} color={colors.ink} />
              </Pressable>
            </View>
            <Text style={[styles.rowSub, { color: colors.mute, marginBottom: spacing.sm }]}>
              Confirm karne ke liye niche exact &quot;{ERASE_CONFIRMATION_PHRASE}&quot; type karo:
            </Text>
            <TextInput
              value={erasePhrase}
              onChangeText={setErasePhrase}
              autoCapitalize="characters"
              placeholder={ERASE_CONFIRMATION_PHRASE}
              placeholderTextColor={colors.mute}
              style={[
                styles.input,
                { backgroundColor: colors.bg, color: colors.ink, borderColor: colors.line },
              ]}
            />
            <Pressable
              disabled={eraseBusy || !isValidEraseConfirmation(erasePhrase)}
              onPress={() => {
                setEraseBusy(true);
                void eraseAllCrebharData()
                  .then(async () => {
                    await resetModuleToggles();
                    await rehydrateAllStores();
                    setLastBackupAt(null);
                    setEraseModalOpen(false);
                    showToast('Sab local data erase ho gaya');
                  })
                  .finally(() => setEraseBusy(false));
              }}
              style={[
                styles.primaryBtn,
                {
                  backgroundColor: colors.bad,
                  borderRadius: radius.row,
                  opacity: isValidEraseConfirmation(erasePhrase) && !eraseBusy ? 1 : 0.45,
                },
              ]}
            >
              <Text style={{ color: colors.onAccent, fontWeight: '700', fontSize: 15 }}>
                {eraseBusy ? 'Erasing...' : 'Permanently Erase Everything'}
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <Modal
        visible={backupModalMode !== null}
        transparent
        animationType="fade"
        onRequestClose={closeBackupModal}
      >
        <View style={[styles.modalBackdrop, { backgroundColor: colors.veil }]}>
          <View
            style={[styles.modalCard, { backgroundColor: colors.card, borderColor: colors.line }]}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.ink }]}>
                {backupModalMode === 'export' ? 'Backup Password Set Karo' : 'Backup Restore Karo'}
              </Text>
              <Pressable onPress={closeBackupModal}>
                <X size={20} color={colors.ink} />
              </Pressable>
            </View>

            <Text style={[styles.rowSub, { color: colors.mute, marginBottom: spacing.md }]}>
              {backupModalMode === 'export'
                ? 'Ye password backup ZIP ko AES-256-GCM se encrypt karega. Password bhul gaye to restore nahi hoga.'
                : 'Backup banate waqt jo password rakha tha wo daalo. Purana data replace hoga.'}
            </Text>

            <TextInput
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              placeholder="Password (min 6 chars)"
              placeholderTextColor={colors.mute}
              style={[
                styles.input,
                { backgroundColor: colors.bg, color: colors.ink, borderColor: colors.line },
              ]}
            />

            {backupModalMode === 'export' ? (
              <TextInput
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry
                placeholder="Password dobara likho"
                placeholderTextColor={colors.mute}
                style={[
                  styles.input,
                  { backgroundColor: colors.bg, color: colors.ink, borderColor: colors.line },
                ]}
              />
            ) : null}

            {backupError ? (
              <Text style={{ color: colors.bad, fontWeight: '600', marginBottom: spacing.sm }}>
                {backupError}
              </Text>
            ) : null}

            <Pressable
              disabled={backupBusy}
              onPress={() => void handleRunBackupAction()}
              style={[styles.primaryWrap, { opacity: backupBusy ? 0.65 : 1 }]}
            >
              <LinearGradient
                colors={[colors.accentGradientStart, colors.accentGradientEnd]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.primaryBtn}
              >
                <Text style={{ color: colors.onAccent, fontWeight: '700', fontSize: 16 }}>
                  {backupBusy
                    ? 'Process ho raha hai...'
                    : backupModalMode === 'export'
                      ? 'Encrypted ZIP Banao'
                      : 'Restore Shuru Karo'}
                </Text>
              </LinearGradient>
            </Pressable>
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  backRow: {
    minHeight: spacing.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 2,
    marginBottom: spacing.xs,
  },
  backText: {
    ...typography.bodyStrong,
  },
  title: {
    ...typography.largeTitle,
    marginBottom: spacing.lg,
  },
  brandCard: {
    borderRadius: radius.card,
    borderWidth: 1,
    padding: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
  },
  brandInfo: {
    flex: 1,
  },
  brandTitle: {
    ...typography.title2,
  },
  brandMeta: {
    ...typography.caption,
    marginTop: 2,
  },
  sectionTitle: {
    ...typography.section,
    marginTop: spacing.xl,
    marginBottom: spacing.sm,
    marginLeft: spacing.xs,
  },
  card: {
    borderRadius: radius.card,
    borderWidth: 1,
    paddingHorizontal: spacing.lg,
  },
  actionRow: {
    minHeight: 58,
    paddingVertical: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  themeRow: {
    minHeight: 58,
    paddingVertical: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  themeText: {
    flex: 1,
  },
  rowTitle: {
    ...typography.bodyStrong,
  },
  rowSub: {
    ...typography.caption,
    marginTop: 2,
  },
  infoRow: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  modalCard: {
    width: '100%',
    maxWidth: 380,
    borderRadius: radius.cardLg,
    borderWidth: 1,
    padding: spacing.xl,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  modalTitle: {
    ...typography.title2,
  },
  input: {
    minHeight: spacing.minTouchTarget,
    borderRadius: radius.sm,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.sm,
    ...typography.body,
  },
  primaryWrap: {
    marginTop: spacing.sm,
    borderRadius: radius.row,
    overflow: 'hidden',
  },
  primaryBtn: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
