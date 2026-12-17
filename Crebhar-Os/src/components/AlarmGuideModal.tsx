import { LinearGradient } from 'expo-linear-gradient';
import {
  AlarmClock,
  BatteryCharging,
  BellRing,
  CheckCircle2,
  Settings,
  X,
} from 'lucide-react-native';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { radius, spacing, typography, useTheme } from '@/core/theme';
import { triggerLightHaptic } from '@/core/utils/haptics';
import { useRemindersStore } from '@/features/reminders';

export function AlarmGuideModal() {
  const { colors } = useTheme();
  const modalMode = useRemindersStore((s) => s.modalMode);
  const permissionStatus = useRemindersStore((s) => s.permissionStatus);
  const canAskAgain = useRemindersStore((s) => s.canAskAgain);
  const requestPermission = useRemindersStore((s) => s.requestPermission);
  const openBatteryGuide = useRemindersStore((s) => s.openBatteryGuide);
  const dismissModal = useRemindersStore((s) => s.dismissModal);
  const openPhoneSettings = useRemindersStore((s) => s.openPhoneSettings);

  if (!modalMode) return null;

  const isPermissionStep = modalMode === 'permission';

  return (
    <Modal visible transparent animationType="fade" onRequestClose={() => dismissModal(true)}>
      <Pressable
        style={[styles.backdrop, { backgroundColor: colors.veil }]}
        onPress={() => dismissModal(true)}
      >
        <Pressable
          style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}
          onPress={() => {}}
        >
          <View style={styles.topRow}>
            <View style={[styles.iconBadge, { backgroundColor: colors.accentTint }]}>
              {isPermissionStep ? (
                <BellRing size={22} color={colors.accent} />
              ) : (
                <AlarmClock size={22} color={colors.accent} />
              )}
            </View>
            <Pressable
              onPress={() => dismissModal(true)}
              accessibilityRole="button"
              accessibilityLabel="Band karo"
              style={[styles.closeBtn, { backgroundColor: colors.bg }]}
            >
              <X size={18} color={colors.ink} />
            </Pressable>
          </View>

          {isPermissionStep ? (
            <>
              <Text style={[styles.title, { color: colors.ink }]}>Time pe sach me alarm baje?</Text>
              <Text style={[styles.body, { color: colors.mute }]}>
                Crebhar koi marketing spam nahi bhejta. Sirf aapke set kiye hue tasks ke liye exact
                alarm aur 10-min snooze chalane ke liye notification permission chahiye.
              </Text>

              <View style={[styles.tipBox, { backgroundColor: colors.bg }]}>
                <CheckCircle2 size={17} color={colors.ok} />
                <Text style={[styles.tipText, { color: colors.ink }]}>
                  Phone locked ho tab bhi alarm ring + vibration milega
                </Text>
              </View>

              <Pressable
                onPress={() => {
                  void triggerLightHaptic();
                  if (!canAskAgain && permissionStatus === 'denied') {
                    void openPhoneSettings();
                    return;
                  }
                  void requestPermission();
                }}
                style={({ pressed }) => [styles.primaryWrap, { opacity: pressed ? 0.88 : 1 }]}
              >
                <LinearGradient
                  colors={[colors.accentGradientStart, colors.accentGradientEnd]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.primaryBtn}
                >
                  <Text style={[styles.primaryText, { color: colors.onAccent }]}>
                    {!canAskAgain && permissionStatus === 'denied'
                      ? 'Phone Settings kholo'
                      : 'Permission allow karo'}
                  </Text>
                </LinearGradient>
              </Pressable>

              <Pressable onPress={openBatteryGuide} style={styles.secondaryBtn}>
                <Text style={[styles.secondaryText, { color: colors.accent }]}>
                  Battery & Exact Alarm guide dekho
                </Text>
              </Pressable>
            </>
          ) : (
            <>
              <Text style={[styles.title, { color: colors.ink }]}>100% Reliable Alarm Setup</Text>
              <Text style={[styles.body, { color: colors.mute }]}>
                Kuch Android phones (MIUI, Samsung, OnePlus, Realme) background alarms rok dete
                hain. Ye 2 settings ek baar ON kar lo:
              </Text>

              <View style={styles.stepsList}>
                <View style={[styles.stepCard, { backgroundColor: colors.bg }]}>
                  <AlarmClock size={18} color={colors.accent} />
                  <View style={styles.stepTextWrap}>
                    <Text style={[styles.stepTitle, { color: colors.ink }]}>
                      1. Alarms &amp; reminders {'→'} Allow
                    </Text>
                    <Text style={[styles.stepSub, { color: colors.mute }]}>
                      Settings &gt; Apps &gt; Crebhar &gt; Alarms &amp; reminders ON rakho
                    </Text>
                  </View>
                </View>

                <View style={[styles.stepCard, { backgroundColor: colors.bg }]}>
                  <BatteryCharging size={18} color={colors.ok} />
                  <View style={styles.stepTextWrap}>
                    <Text style={[styles.stepTitle, { color: colors.ink }]}>
                      2. Battery {'→'} Unrestricted
                    </Text>
                    <Text style={[styles.stepSub, { color: colors.mute }]}>
                      Settings &gt; Apps &gt; Crebhar &gt; Battery &gt; Unrestricted chuno
                    </Text>
                  </View>
                </View>
              </View>

              <Pressable
                onPress={() => {
                  void triggerLightHaptic();
                  void openPhoneSettings();
                }}
                style={({ pressed }) => [styles.primaryWrap, { opacity: pressed ? 0.88 : 1 }]}
              >
                <LinearGradient
                  colors={[colors.accentGradientStart, colors.accentGradientEnd]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.primaryBtn}
                >
                  <Settings size={17} color={colors.onAccent} />
                  <Text style={[styles.primaryText, { color: colors.onAccent }]}>
                    Phone Settings kholo
                  </Text>
                </LinearGradient>
              </Pressable>

              <Pressable onPress={() => dismissModal(true)} style={styles.secondaryBtn}>
                <Text style={[styles.secondaryText, { color: colors.mute }]}>Samajh gaya</Text>
              </Pressable>
            </>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    borderRadius: radius.cardLg,
    borderWidth: 1,
    padding: spacing.xl,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  iconBadge: {
    width: 48,
    height: 48,
    borderRadius: radius.row,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtn: {
    width: spacing.minTouchTarget,
    height: spacing.minTouchTarget,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    ...typography.title2,
  },
  body: {
    ...typography.body,
    marginTop: spacing.sm,
  },
  tipBox: {
    marginTop: spacing.lg,
    borderRadius: radius.sm,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  tipText: {
    ...typography.caption,
    fontWeight: '600',
    flex: 1,
  },
  stepsList: {
    marginTop: spacing.lg,
    gap: spacing.sm,
  },
  stepCard: {
    borderRadius: radius.row,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  stepTextWrap: {
    flex: 1,
    gap: 2,
  },
  stepTitle: {
    ...typography.bodyStrong,
    fontSize: 15,
  },
  stepSub: {
    ...typography.caption,
  },
  primaryWrap: {
    marginTop: spacing.xl,
    borderRadius: radius.row,
    overflow: 'hidden',
  },
  primaryBtn: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  primaryText: {
    ...typography.bodyStrong,
  },
  secondaryBtn: {
    marginTop: spacing.sm,
    minHeight: spacing.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryText: {
    ...typography.caption,
    fontSize: 14,
    fontWeight: '600',
  },
});
