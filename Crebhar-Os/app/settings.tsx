import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import {
  AlarmClock,
  BatteryCharging,
  BellRing,
  Check,
  ChevronLeft,
  Lock,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { BrandLogo } from '@/components/BrandLogo';
import { ScreenContainer } from '@/components/ScreenContainer';
import { radius, spacing, THEME_LABELS, THEME_MODES, typography, useTheme } from '@/core/theme';
import { triggerLightHaptic, triggerSelectionHaptic } from '@/core/utils/haptics';
import { useRemindersStore } from '@/features/reminders';
import { useTasksStore } from '@/features/tasks';

export default function SettingsScreen() {
  const { mode, colors, setMode } = useTheme();
  const router = useRouter();

  const permissionStatus = useRemindersStore((s) => s.permissionStatus);
  const openPermissionModal = useRemindersStore((s) => s.openPermissionModal);
  const openBatteryGuide = useRemindersStore((s) => s.openBatteryGuide);
  const triggerTestNotification = useRemindersStore((s) => s.triggerTestNotification);
  const rescheduleAlarms = useTasksStore((s) => s.rescheduleAlarms);
  const showToast = useTasksStore((s) => s.showToast);

  const permLabel =
    permissionStatus === 'granted'
      ? 'Allowed'
      : permissionStatus === 'denied'
        ? 'Blocked — Settings me ON karo'
        : 'Allow nahi hui';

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
            Version {Constants.expoConfig?.version ?? '0.3.0'} · Local-first Android build
          </Text>
        </View>
      </View>

      <Text style={[styles.sectionTitle, { color: colors.mute }]}>Reminders & Alarm</Text>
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

      <Text style={[styles.sectionTitle, { color: colors.mute }]}>Security & Architecture</Text>
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
        <View style={styles.infoRow}>
          <ShieldCheck size={18} color={colors.ok} />
          <Text style={[styles.rowTitle, { color: colors.ink }]}>
            Offline SQLite storage (Live)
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
            Biometric Vault Lock + FLAG_SECURE (v0.5)
          </Text>
        </View>
      </View>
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
});
