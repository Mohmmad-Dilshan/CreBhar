import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Mic, X } from 'lucide-react-native';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { radius, spacing, typography, useTheme } from '@/core/theme';
import { triggerLightHaptic } from '@/core/utils/haptics';

const DAY_CHIPS = ['Aaj', 'Kal', 'Parso'] as const;

export default function AddPlaceholderSheet() {
  const { colors } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [draft, setDraft] = useState('');
  const [selectedDay, setSelectedDay] = useState<string>('Aaj');
  const [notice, setNotice] = useState(false);

  const handleClose = () => {
    router.back();
  };

  const handlePlaceholderSave = () => {
    void triggerLightHaptic();
    setNotice(true);
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.flex}
    >
      <Pressable style={[styles.backdrop, { backgroundColor: colors.veil }]} onPress={handleClose}>
        <Pressable
          style={[
            styles.sheet,
            {
              backgroundColor: colors.card,
              paddingBottom: Math.max(insets.bottom, spacing.xl) + spacing.md,
            },
          ]}
          onPress={() => {}}
        >
          <View style={[styles.grabber, { backgroundColor: colors.line }]} />

          <View style={styles.topRow}>
            <Text style={[styles.sheetTitle, { color: colors.ink }]}>Naya kaam (v0.1 preview)</Text>
            <Pressable
              onPress={handleClose}
              accessibilityRole="button"
              accessibilityLabel="Band karo"
              style={({ pressed }) => [
                styles.closeButton,
                { backgroundColor: colors.bg, opacity: pressed ? 0.75 : 1 },
              ]}
            >
              <X size={18} color={colors.ink} />
            </Pressable>
          </View>

          <View style={[styles.inputBox, { backgroundColor: colors.bg }]}>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder="Kya karna hai? (e.g. Kal 9 baje meeting)"
              placeholderTextColor={colors.mute}
              style={[styles.input, { color: colors.ink }]}
            />
            <View style={[styles.micBadge, { backgroundColor: colors.accentTint }]}>
              <Mic size={18} color={colors.accent} />
            </View>
          </View>

          <Text style={[styles.label, { color: colors.mute }]}>Kab</Text>
          <View style={styles.chipsRow}>
            {DAY_CHIPS.map((chip) => {
              const active = chip === selectedDay;
              return (
                <Pressable
                  key={chip}
                  onPress={() => setSelectedDay(chip)}
                  style={[styles.chip, { backgroundColor: active ? colors.accent : colors.bg }]}
                >
                  <Text style={[styles.chipText, { color: active ? colors.onAccent : colors.ink }]}>
                    {chip}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {notice ? (
            <View style={[styles.noticeBox, { backgroundColor: colors.accentTint }]}>
              <Text style={[styles.noticeText, { color: colors.accent }]}>
                Abhi v0.1 placeholder sheet hai — v0.2 me SQLite save, alarms aur swipe chalu honge.
              </Text>
            </View>
          ) : null}

          <Pressable
            onPress={handlePlaceholderSave}
            accessibilityRole="button"
            style={({ pressed }) => [styles.primaryBtnWrap, { opacity: pressed ? 0.9 : 1 }]}
          >
            <LinearGradient
              colors={[colors.accentGradientStart, colors.accentGradientEnd]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.primaryBtn}
            >
              <Text style={[styles.primaryBtnText, { color: colors.onAccent }]}>
                Add task (v0.2 me save hoga)
              </Text>
            </LinearGradient>
          </Pressable>
        </Pressable>
      </Pressable>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    paddingTop: spacing.md,
    paddingHorizontal: spacing.xl,
  },
  grabber: {
    width: 40,
    height: 5,
    borderRadius: radius.pill,
    alignSelf: 'center',
    marginBottom: spacing.lg,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  sheetTitle: {
    ...typography.title2,
  },
  closeButton: {
    width: spacing.minTouchTarget,
    height: spacing.minTouchTarget,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inputBox: {
    borderRadius: radius.row,
    paddingLeft: spacing.lg,
    paddingRight: spacing.sm,
    paddingVertical: spacing.xs,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  input: {
    flex: 1,
    minHeight: spacing.minTouchTarget,
    ...typography.body,
  },
  micBadge: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    ...typography.caption,
    fontWeight: '600',
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  chipsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  chip: {
    minHeight: spacing.minTouchTarget,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipText: {
    ...typography.caption,
    fontWeight: '600',
  },
  noticeBox: {
    marginTop: spacing.lg,
    borderRadius: radius.sm,
    padding: spacing.md,
  },
  noticeText: {
    ...typography.caption,
    fontWeight: '600',
  },
  primaryBtnWrap: {
    marginTop: spacing.xl,
    borderRadius: radius.row,
    overflow: 'hidden',
  },
  primaryBtn: {
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    ...typography.bodyStrong,
  },
});
