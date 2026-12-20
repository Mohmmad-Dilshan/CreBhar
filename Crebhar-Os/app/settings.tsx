import Constants from 'expo-constants';
import * as DocumentPicker from 'expo-document-picker';
import {
  AlarmClock,
  BatteryCharging,
  BellRing,
  BookOpen,
  Check,
  Download,
  Eclipse,
  FileSpreadsheet,
  Globe,
  Lock,
  Moon,
  Palette,
  RefreshCw,
  ShieldCheck,
  Sun,
  SunMoon,
  Trash2,
  Upload,
} from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { StyleSheet, Switch, Text, TextInput, View } from 'react-native';

import { BrandLogo } from '@/components/BrandLogo';
import { ScreenContainer } from '@/components/ScreenContainer';
import {
  AppHeader,
  ConfirmSheet,
  FormSheet,
  GroupedSection,
  InlineBanner,
  ListRow,
} from '@/components/ui';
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
import { useI18n } from '@/core/i18n';
import {
  ERASE_CONFIRMATION_PHRASE,
  eraseAllCrebharData,
  isValidEraseConfirmation,
} from '@/core/security/eraseAllData';
import { OPTIONAL_MODULE_META, useModuleTogglesStore } from '@/core/storage/moduleToggles';
import {
  loadHapticsEnabled,
  loadLastBackupAt,
  saveHapticsEnabled,
  type AlarmSoundMode,
} from '@/core/storage/preferences';
import {
  palettes,
  radius,
  spacing,
  THEME_MODES,
  typography,
  useTheme,
  type ThemeMode,
} from '@/core/theme';
import {
  isHapticsEnabledRuntime,
  setHapticsEnabledRuntime,
  triggerLightHaptic,
  triggerSelectionHaptic,
} from '@/core/utils/haptics';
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

const THEME_TITLE_KEY = {
  light: 'theme_light_title',
  dark: 'theme_dark_title',
  midnight: 'theme_midnight_title',
  cream: 'theme_cream_title',
  auto: 'theme_auto_title',
} as const;

const THEME_SUB_KEY = {
  light: 'theme_light_sub',
  dark: 'theme_dark_sub',
  midnight: 'theme_midnight_sub',
  cream: 'theme_cream_sub',
  auto: 'theme_auto_sub',
} as const;

function ThemeSwatchIcon({ item, color }: { item: ThemeMode; color: string }) {
  if (item === 'midnight') return <Eclipse size={17} color={color} strokeWidth={2.2} />;
  if (item === 'dark') return <Moon size={17} color={color} strokeWidth={2.2} />;
  if (item === 'cream') return <Palette size={17} color={color} strokeWidth={2.2} />;
  if (item === 'auto') return <SunMoon size={17} color={color} strokeWidth={2.2} />;
  return <Sun size={17} color={color} strokeWidth={2.2} />;
}

export default function SettingsScreen() {
  const { mode, colors, setMode } = useTheme();
  const { t, language, setLanguage, availableLanguages } = useI18n();

  const permissionStatus = useRemindersStore((s) => s.permissionStatus);
  const alarmVibration = useRemindersStore((s) => s.alarmVibration);
  const alarmSoundMode = useRemindersStore((s) => s.alarmSoundMode);
  const setAlarmVibration = useRemindersStore((s) => s.setAlarmVibration);
  const setAlarmSoundMode = useRemindersStore((s) => s.setAlarmSoundMode);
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
  const [eraseConfirmStep1, setEraseConfirmStep1] = useState(false);
  const [eraseModalOpen, setEraseModalOpen] = useState(false);
  const [erasePhrase, setErasePhrase] = useState('');
  const [eraseBusy, setEraseBusy] = useState(false);
  const [statusBanner, setStatusBanner] = useState<{
    tone: 'info' | 'error' | 'success';
    text: string;
  } | null>(null);
  const [quietHours, setQuietHours] = useState<QuietHoursConfig>(DEFAULT_QUIET_HOURS);
  const [touchHaptics, setTouchHaptics] = useState<boolean>(() => isHapticsEnabledRuntime());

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
    void loadHapticsEnabled().then((val) => {
      setTouchHaptics(val);
      setHapticsEnabledRuntime(val);
    });
  }, []);

  const backupDue = isBackupOverdue(lastBackupAt);
  const backupSubLabel = lastBackupAt
    ? `Last backup: ${lastBackupAt.slice(0, 10)}${backupDue ? ' (30+ days — backup recommended)' : ''}`
    : 'No backup yet — encrypted backup recommended every 30 days';

  const permLabel =
    permissionStatus === 'granted'
      ? 'Allowed'
      : permissionStatus === 'denied'
        ? 'Blocked — enable in device Settings'
        : 'Not granted yet';

  const closeBackupModal = () => {
    setBackupModalMode(null);
    setPickedRestoreUri(null);
    setPassword('');
    setConfirmPassword('');
    setBackupError(null);
  };

  const handleStartRestore = async () => {
    try {
      const picked = await DocumentPicker.getDocumentAsync({
        type: ['application/zip', 'application/octet-stream', '*/*'],
        copyToCacheDirectory: true,
      });
      if (picked.canceled || !picked.assets[0]?.uri) return;
      setPickedRestoreUri(picked.assets[0].uri);
      setBackupError(null);
      setBackupModalMode('restore');
    } catch {
      setStatusBanner({ tone: 'error', text: 'Could not open file picker.' });
    }
  };

  const handleRunBackupAction = async () => {
    if (backupBusy) return;
    setBackupError(null);

    if (backupModalMode === 'export') {
      if (password.trim().length < 6) {
        setBackupError('Use at least 6 characters for the backup password.');
        return;
      }
      if (password.trim() !== confirmPassword.trim()) {
        setBackupError('Passwords do not match.');
        return;
      }
      setBackupBusy(true);
      try {
        await exportAndShareEncryptedBackup(password);
        const nowIso = new Date().toISOString();
        setLastBackupAt(nowIso);
        void triggerLightHaptic();
        closeBackupModal();
        showToast('Encrypted backup ZIP ready');
      } catch (err) {
        setBackupError(err instanceof Error ? err.message : 'Backup export failed');
      } finally {
        setBackupBusy(false);
      }
      return;
    }

    if (backupModalMode === 'restore' && pickedRestoreUri) {
      if (password.trim().length < 6) {
        setBackupError('Enter your backup password.');
        return;
      }
      setBackupBusy(true);
      try {
        const res = await restoreEncryptedBackupFromFile(pickedRestoreUri, password);
        await rehydrateAllStores();
        void triggerLightHaptic();
        closeBackupModal();
        setStatusBanner({
          tone: 'success',
          text: `Restored ${res.tasksCount} tasks and ${res.docsCount} documents.`,
        });
      } catch (err) {
        setBackupError(err instanceof Error ? err.message : 'Restore failed');
      } finally {
        setBackupBusy(false);
      }
    }
  };

  return (
    <ScreenContainer bottomInsetSpace={48}>
      <AppHeader title={t('settings_title')} backLabel={t('tab_more')} />

      <InlineBanner
        tone={statusBanner?.tone}
        message={statusBanner?.text ?? null}
        onDismiss={() => setStatusBanner(null)}
      />

      <View style={[styles.brandCard, { backgroundColor: colors.card, borderColor: colors.line }]}>
        <BrandLogo size={54} />
        <View style={styles.brandInfo}>
          <Text style={[styles.brandTitle, { color: colors.ink }]}>Crebhar</Text>
          <Text style={[styles.brandMeta, { color: colors.mute }]}>
            {t('settings_version_label')} · {Constants.expoConfig?.version ?? '3.2.0'}
          </Text>
        </View>
      </View>

      <GroupedSection title={t('settings_section_language')}>
        {availableLanguages.map((lang, idx) => {
          const selected = lang.code === language;
          return (
            <ListRow
              key={lang.code}
              icon={
                <Globe size={17} color={selected ? colors.accent : colors.mute} strokeWidth={2.2} />
              }
              iconBg={selected ? colors.accentTint : colors.line}
              title={lang.nativeLabel}
              subtitle={lang.englishLabel}
              showDivider={idx < availableLanguages.length - 1}
              rightSlot={
                selected ? <Check size={18} color={colors.accent} strokeWidth={2.5} /> : undefined
              }
              onPress={() => {
                void triggerSelectionHaptic();
                void setLanguage(lang.code);
              }}
            />
          );
        })}
      </GroupedSection>

      <GroupedSection title={t('settings_section_theme')}>
        {THEME_MODES.map((item, idx) => {
          const selected = item === mode;
          const swatchBg = item === 'auto' ? colors.accent : palettes[item].bg;
          const swatchIconColor = item === 'auto' ? colors.onAccent : palettes[item].accent;
          return (
            <ListRow
              key={item}
              icon={<ThemeSwatchIcon item={item} color={swatchIconColor} />}
              iconBg={swatchBg}
              title={t(THEME_TITLE_KEY[item])}
              subtitle={t(THEME_SUB_KEY[item])}
              showDivider={idx < THEME_MODES.length - 1}
              rightSlot={
                selected ? <Check size={18} color={colors.accent} strokeWidth={2.5} /> : undefined
              }
              onPress={() => {
                void triggerSelectionHaptic();
                setMode(item);
              }}
            />
          );
        })}
      </GroupedSection>

      <GroupedSection title={t('settings_section_backup')}>
        <ListRow
          icon={<Download size={17} color={backupDue ? colors.sun : colors.ok} strokeWidth={2.2} />}
          iconBg={`${backupDue ? colors.sun : colors.ok}1F`}
          title="Encrypted Backup Export (ZIP)"
          subtitle={backupSubLabel}
          showChevron
          onPress={() => {
            setBackupError(null);
            setBackupModalMode('export');
          }}
        />
        <ListRow
          icon={<Upload size={17} color={colors.accent} strokeWidth={2.2} />}
          iconBg={colors.accentTint}
          title="Restore from Encrypted ZIP"
          subtitle="Restore all local data on a new device"
          showChevron
          onPress={() => void handleStartRestore()}
        />
        <ListRow
          icon={<FileSpreadsheet size={17} color={colors.ok} strokeWidth={2.2} />}
          iconBg={`${colors.ok}1F`}
          title="Export Tasks CSV"
          subtitle="Spreadsheet-ready task export"
          showChevron
          onPress={() => {
            void exportTasksCsvAndShare()
              .then(() => showToast('Tasks CSV export ready'))
              .catch(() => setStatusBanner({ tone: 'error', text: 'CSV export failed.' }));
          }}
        />
        <ListRow
          icon={<FileSpreadsheet size={17} color={colors.ink} strokeWidth={2.2} />}
          iconBg={colors.line}
          title="Export Metadata JSON"
          subtitle="Structured snapshot of local database"
          showChevron
          onPress={() => {
            void exportSnapshotJsonAndShare()
              .then(() => showToast('JSON snapshot export ready'))
              .catch(() => setStatusBanner({ tone: 'error', text: 'JSON export failed.' }));
          }}
        />
        <ListRow
          icon={<BookOpen size={17} color={colors.accent} strokeWidth={2.2} />}
          iconBg={colors.accentTint}
          title={t('settings_restore_guide')}
          subtitle="Safe device transfer steps"
          showChevron
          showDivider={false}
          onPress={() => setRestoreGuideOpen(true)}
        />
      </GroupedSection>

      <GroupedSection title={t('settings_section_modules')}>
        {OPTIONAL_MODULE_META.map((mod, idx) => (
          <ListRow
            key={mod.id}
            title={mod.label}
            subtitle={mod.description}
            showDivider={idx < OPTIONAL_MODULE_META.length - 1}
            rightSlot={
              <Switch
                value={moduleToggles[mod.id]}
                onValueChange={(val) => {
                  void triggerSelectionHaptic();
                  void setModuleEnabled(mod.id, val);
                }}
                trackColor={{ false: colors.line, true: colors.accent }}
              />
            }
          />
        ))}
      </GroupedSection>

      <GroupedSection title={t('settings_section_reminders')}>
        <ListRow
          icon={
            <BellRing
              size={17}
              color={permissionStatus === 'granted' ? colors.ok : colors.sun}
              strokeWidth={2.2}
            />
          }
          iconBg={`${permissionStatus === 'granted' ? colors.ok : colors.sun}1F`}
          title="Notification Permission"
          subtitle={permLabel}
          showChevron
          onPress={() => openPermissionModal()}
        />
        <ListRow
          icon={<BatteryCharging size={17} color={colors.accent} strokeWidth={2.2} />}
          iconBg={colors.accentTint}
          title="Exact Alarm & Battery Guide"
          subtitle="Keep reminders reliable on lock screen"
          showChevron
          onPress={() => openBatteryGuide()}
        />
        <ListRow
          icon={<AlarmClock size={17} color={colors.sun} strokeWidth={2.2} />}
          iconBg={`${colors.sun}1F`}
          title="Test Alarm (5 sec)"
          subtitle="Verify notification delivery right now"
          showChevron
          onPress={() => {
            void triggerTestNotification().then((ok) => {
              showToast(ok ? 'Test alarm in 5 seconds' : 'Allow notifications first');
            });
          }}
        />
        <ListRow
          icon={<RefreshCw size={17} color={colors.accent} strokeWidth={2.2} />}
          iconBg={colors.accentTint}
          title="Reschedule All Alarms"
          subtitle="Re-sync system alarms with saved tasks"
          showChevron
          onPress={() => void rescheduleAlarms()}
        />
        <ListRow
          title={t('settings_quiet_hours')}
          subtitle={t('settings_quiet_hours_sub')}
          rightSlot={
            <Switch
              value={quietHours.enabled}
              onValueChange={(enabled) => {
                const next: QuietHoursConfig = { ...quietHours, enabled };
                setQuietHours(next);
                void saveQuietHoursConfig(next);
              }}
              trackColor={{ false: colors.line, true: colors.accent }}
            />
          }
        />
        <ListRow
          title="Alarm Vibration"
          subtitle="Off by default — sound-only alert"
          rightSlot={
            <Switch
              value={alarmVibration}
              onValueChange={(val) => {
                void setAlarmVibration(val);
                showToast(val ? 'Alarm vibration ON' : 'Alarm vibration OFF');
              }}
              trackColor={{ false: colors.line, true: colors.accent }}
            />
          }
        />
        <ListRow
          title="Touch Vibration (Haptics)"
          subtitle="Off by default — silent smooth taps"
          rightSlot={
            <Switch
              value={touchHaptics}
              onValueChange={(val) => {
                setTouchHaptics(val);
                setHapticsEnabledRuntime(val);
                void saveHapticsEnabled(val);
                showToast(val ? 'Touch vibration ON' : 'Touch vibration OFF');
              }}
              trackColor={{ false: colors.line, true: colors.accent }}
            />
          }
        />
        {(
          [
            {
              id: 'alarm' as AlarmSoundMode,
              label: 'Alarm Sound: Exact Ring',
              sub: 'Uses alarm audio stream & DND bypass',
            },
            {
              id: 'gentle' as AlarmSoundMode,
              label: 'Alarm Sound: Gentle',
              sub: 'Uses standard notification sound',
            },
            {
              id: 'silent' as AlarmSoundMode,
              label: 'Alarm Sound: Silent Visual',
              sub: 'Shows banner only with no sound',
            },
          ] as const
        ).map((item, idx, arr) => {
          const selected = alarmSoundMode === item.id;
          return (
            <ListRow
              key={item.id}
              title={item.label}
              subtitle={item.sub}
              showDivider={idx < arr.length - 1}
              rightSlot={
                selected ? <Check size={18} color={colors.accent} strokeWidth={2.5} /> : undefined
              }
              onPress={() => {
                void setAlarmSoundMode(item.id);
                showToast(`Updated: ${item.label}`);
              }}
            />
          );
        })}
      </GroupedSection>

      <GroupedSection title={t('settings_section_security')}>
        <ListRow
          icon={<ShieldCheck size={17} color={colors.ok} strokeWidth={2.2} />}
          iconBg={`${colors.ok}1F`}
          title="Offline SQLite + AES-GCM Backup"
          subtitle="Data stays on your device until you export"
        />
        <ListRow
          icon={<Lock size={17} color={colors.accent} strokeWidth={2.2} />}
          iconBg={colors.accentTint}
          title="Biometric Vault Lock + Screen Shield"
          subtitle="Sensitive docs protected with OS auth"
        />
        <ListRow
          icon={<Trash2 size={17} color={colors.bad} strokeWidth={2.2} />}
          iconBg={`${colors.bad}1F`}
          title={t('settings_erase_title')}
          subtitle={t('settings_erase_sub')}
          destructive
          showChevron
          showDivider={false}
          onPress={() => setEraseConfirmStep1(true)}
        />
      </GroupedSection>

      <FormSheet
        visible={restoreGuideOpen}
        title={t('settings_restore_guide')}
        onClose={() => setRestoreGuideOpen(false)}
        cancelLabel={t('common_close')}
      >
        <Text style={[styles.guideText, { color: colors.ink }]}>
          1. On your previous device, open Settings {'→'} Encrypted Backup Export and save the .zip
          file with a strong password.{'\n\n'}
          2. Install Crebhar on the new device and open Settings {'→'} Restore from Encrypted ZIP.
          {'\n\n'}
          3. Select the .zip file and enter the exact same password.{'\n\n'}
          4. After restore finishes, tap Reschedule All Alarms so task notifications sync cleanly.
        </Text>
      </FormSheet>

      <ConfirmSheet
        visible={eraseConfirmStep1}
        title="Step 1 of 2: Erase All Data?"
        message="All tasks, accounts, transactions, goals, notes, vault documents, and PIN will be permanently deleted. Make sure you have an encrypted backup first."
        confirmLabel="Continue"
        onCancel={() => setEraseConfirmStep1(false)}
        onConfirm={() => {
          setEraseConfirmStep1(false);
          setErasePhrase('');
          setEraseModalOpen(true);
        }}
      />

      <FormSheet
        visible={eraseModalOpen}
        title={`Type ${ERASE_CONFIRMATION_PHRASE}`}
        onClose={() => setEraseModalOpen(false)}
        primaryLabel={eraseBusy ? 'Erasing...' : 'Erase All'}
        primaryDestructive
        primaryDisabled={eraseBusy || !isValidEraseConfirmation(erasePhrase)}
        onPrimaryPress={() => {
          setEraseBusy(true);
          void eraseAllCrebharData()
            .then(async () => {
              await resetModuleToggles();
              await rehydrateAllStores();
              setLastBackupAt(null);
              setEraseModalOpen(false);
              showToast('All local data erased');
            })
            .catch(() => {
              setEraseModalOpen(false);
              setStatusBanner({ tone: 'error', text: 'Could not finish erasing local data.' });
            })
            .finally(() => setEraseBusy(false));
        }}
      >
        <Text style={[styles.sheetHint, { color: colors.mute }]}>
          Type &quot;{ERASE_CONFIRMATION_PHRASE}&quot; below to confirm permanent removal:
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
      </FormSheet>

      <FormSheet
        visible={backupModalMode !== null}
        title={backupModalMode === 'export' ? 'Export Backup ZIP' : 'Restore Backup ZIP'}
        onClose={closeBackupModal}
        primaryLabel={
          backupBusy ? 'Working...' : backupModalMode === 'export' ? 'Export' : 'Restore'
        }
        primaryDisabled={backupBusy}
        errorText={backupError}
        onPrimaryPress={() => void handleRunBackupAction()}
      >
        <Text style={[styles.sheetHint, { color: colors.mute }]}>
          {backupModalMode === 'export'
            ? 'Your backup is encrypted using AES-256-GCM. Save this password safely — it cannot be recovered.'
            : 'Enter the password used when creating this backup. Existing local data will be replaced.'}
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
            placeholder="Confirm password"
            placeholderTextColor={colors.mute}
            style={[
              styles.input,
              { backgroundColor: colors.bg, color: colors.ink, borderColor: colors.line },
            ]}
          />
        ) : null}
      </FormSheet>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  brandCard: {
    borderRadius: radius.card,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    marginBottom: spacing.xl,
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
  guideText: {
    ...typography.body,
    lineHeight: 23,
  },
  sheetHint: {
    ...typography.caption,
    marginBottom: spacing.xs,
  },
  input: {
    minHeight: spacing.minTouchTarget + 2,
    borderRadius: radius.sm,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.md,
    ...typography.body,
  },
});
