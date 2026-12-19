import { LinearGradient } from 'expo-linear-gradient';
import { Fingerprint, Lock, ShieldCheck } from 'lucide-react-native';
import { useEffect, useState, type ReactNode } from 'react';
import {
  AppState,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { useVaultScreenProtection } from '@/core/security';
import { radius, spacing, typography, useTheme } from '@/core/theme';
import { triggerLightHaptic } from '@/core/utils/haptics';
import { useVaultStore } from '@/features/vault';

export function VaultLockGate({ children }: { children: ReactNode }) {
  useVaultScreenProtection();

  const { colors } = useTheme();
  const lockChecked = useVaultStore((s) => s.lockChecked);
  const pinConfigured = useVaultStore((s) => s.pinConfigured);
  const unlocked = useVaultStore((s) => s.unlocked);
  const biometricAvailable = useVaultStore((s) => s.biometricAvailable);
  const biometricEnabled = useVaultStore((s) => s.biometricEnabled);
  const error = useVaultStore((s) => s.error);

  const initLockStatus = useVaultStore((s) => s.initLockStatus);
  const configurePinAndUnlock = useVaultStore((s) => s.configurePinAndUnlock);
  const unlockWithPin = useVaultStore((s) => s.unlockWithPin);
  const unlockWithBiometrics = useVaultStore((s) => s.unlockWithBiometrics);
  const noteAppBackgrounded = useVaultStore((s) => s.noteAppBackgrounded);
  const checkAutoLockOnActive = useVaultStore((s) => s.checkAutoLockOnActive);
  const clearError = useVaultStore((s) => s.clearError);

  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [localMsg, setLocalMsg] = useState<string | null>(null);

  useEffect(() => {
    void initLockStatus();
  }, [initLockStatus]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'background' || nextState === 'inactive') {
        noteAppBackgrounded();
      } else if (nextState === 'active') {
        checkAutoLockOnActive();
      }
    });
    return () => sub.remove();
  }, [checkAutoLockOnActive, noteAppBackgrounded]);

  useEffect(() => {
    if (lockChecked && pinConfigured && !unlocked && biometricAvailable && biometricEnabled) {
      void unlockWithBiometrics();
    }
  }, [
    biometricAvailable,
    biometricEnabled,
    lockChecked,
    pinConfigured,
    unlocked,
    unlockWithBiometrics,
  ]);

  if (unlocked) {
    return <>{children}</>;
  }

  const handleSetupPin = async () => {
    setLocalMsg(null);
    if (pin.trim().length < 4) {
      setLocalMsg('Kam se kam 4 digits ka PIN daalo');
      return;
    }
    if (pin.trim() !== confirmPin.trim()) {
      setLocalMsg('Dono PIN match nahi ho rahe');
      return;
    }
    const ok = await configurePinAndUnlock(pin.trim());
    if (ok) {
      void triggerLightHaptic();
      setPin('');
      setConfirmPin('');
    }
  };

  const handleUnlockPin = async () => {
    setLocalMsg(null);
    const ok = await unlockWithPin(pin.trim());
    if (ok) {
      void triggerLightHaptic();
      setPin('');
    }
  };

  const activeError = localMsg ?? error;

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={[styles.container, { backgroundColor: colors.bg }]}
    >
      <ScrollView
        contentContainerStyle={styles.scrollCenter}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
          <View style={[styles.iconWrap, { backgroundColor: colors.accentTint }]}>
            <Lock size={28} color={colors.accent} />
          </View>

          <Text style={[styles.title, { color: colors.ink }]}>
            {!lockChecked
              ? 'Vault check ho raha hai...'
              : pinConfigured
                ? 'Vault Locked'
                : 'Vault PIN set karo'}
          </Text>

          <Text style={[styles.subtitle, { color: colors.mute }]}>
            {pinConfigured
              ? 'Screenshots blocked hain (FLAG_SECURE). Khole ke liye PIN ya Fingerprint use karo.'
              : 'Documents private folder me save hote hain. Ek 4–6 digit PIN banao.'}
          </Text>

          {lockChecked ? (
            <>
              <TextInput
                value={pin}
                onChangeText={(v) => {
                  setPin(v.replace(/\D/g, '').slice(0, 6));
                  if (activeError) {
                    setLocalMsg(null);
                    clearError();
                  }
                }}
                keyboardType="number-pad"
                secureTextEntry
                placeholder="4–6 digit PIN"
                placeholderTextColor={colors.mute}
                returnKeyType={pinConfigured ? 'done' : 'next'}
                onSubmitEditing={() => {
                  if (pinConfigured) void handleUnlockPin();
                }}
                style={[
                  styles.input,
                  { backgroundColor: colors.bg, color: colors.ink, borderColor: colors.line },
                ]}
              />

              {!pinConfigured ? (
                <TextInput
                  value={confirmPin}
                  onChangeText={(v) => {
                    setConfirmPin(v.replace(/\D/g, '').slice(0, 6));
                    if (localMsg) setLocalMsg(null);
                  }}
                  keyboardType="number-pad"
                  secureTextEntry
                  placeholder="PIN dobara likho"
                  placeholderTextColor={colors.mute}
                  returnKeyType="done"
                  onSubmitEditing={() => void handleSetupPin()}
                  style={[
                    styles.input,
                    { backgroundColor: colors.bg, color: colors.ink, borderColor: colors.line },
                  ]}
                />
              ) : null}

              {activeError ? (
                <Text style={[styles.errorText, { color: colors.bad }]}>{activeError}</Text>
              ) : null}

              <Pressable
                onPress={() => void (pinConfigured ? handleUnlockPin() : handleSetupPin())}
                style={({ pressed }) => [styles.primaryWrap, { opacity: pressed ? 0.88 : 1 }]}
              >
                <LinearGradient
                  colors={[colors.accentGradientStart, colors.accentGradientEnd]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.primaryBtn}
                >
                  <Text style={[styles.primaryText, { color: colors.onAccent }]}>
                    {pinConfigured ? 'PIN se kholo' : 'PIN set & Vault kholo'}
                  </Text>
                </LinearGradient>
              </Pressable>

              {pinConfigured && biometricAvailable && biometricEnabled ? (
                <Pressable
                  onPress={() => {
                    void triggerLightHaptic();
                    void unlockWithBiometrics();
                  }}
                  style={[styles.bioBtn, { backgroundColor: colors.bg }]}
                >
                  <Fingerprint size={18} color={colors.accent} />
                  <Text style={[styles.bioText, { color: colors.accent }]}>
                    Fingerprint / Face se kholo
                  </Text>
                </Pressable>
              ) : null}

              <View style={styles.securityNote}>
                <ShieldCheck size={14} color={colors.ok} />
                <Text style={[styles.securityNoteText, { color: colors.mute }]}>
                  1 min background pe auto-lock · AI ko vault data kabhi nahi jata
                </Text>
              </View>
            </>
          ) : null}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollCenter: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  card: {
    width: '100%',
    maxWidth: 400,
    borderRadius: radius.cardLg,
    borderWidth: 1,
    padding: spacing.xxl,
    alignItems: 'center',
  },
  iconWrap: {
    width: 64,
    height: 64,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  title: {
    ...typography.title2,
    textAlign: 'center',
  },
  subtitle: {
    ...typography.caption,
    fontSize: 14,
    textAlign: 'center',
    marginTop: spacing.xs,
    marginBottom: spacing.lg,
  },
  input: {
    width: '100%',
    minHeight: 48,
    borderRadius: radius.row,
    borderWidth: 1,
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.sm,
    textAlign: 'center',
    fontSize: 18,
    letterSpacing: 6,
    fontWeight: '700',
  },
  errorText: {
    ...typography.caption,
    fontWeight: '600',
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  primaryWrap: {
    width: '100%',
    marginTop: spacing.sm,
    borderRadius: radius.row,
    overflow: 'hidden',
  },
  primaryBtn: {
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: {
    ...typography.bodyStrong,
  },
  bioBtn: {
    width: '100%',
    marginTop: spacing.md,
    minHeight: spacing.minTouchTarget,
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  bioText: {
    ...typography.caption,
    fontSize: 14,
    fontWeight: '700',
  },
  securityNote: {
    marginTop: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  securityNoteText: {
    fontSize: 11,
    fontWeight: '500',
    flexShrink: 1,
  },
});
