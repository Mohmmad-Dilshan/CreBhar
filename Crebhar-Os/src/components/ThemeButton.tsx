import { Check, Moon, Palette, Sun, SunMoon } from 'lucide-react-native';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { radius, spacing, THEME_LABELS, THEME_MODES, typography, useTheme } from '@/core/theme';
import type { ThemeMode } from '@/core/theme';
import { triggerLightHaptic, triggerSelectionHaptic } from '@/core/utils/haptics';

function ModeIcon({ mode, color, size = 20 }: { mode: ThemeMode; color: string; size?: number }) {
  if (mode === 'dark') return <Moon size={size} color={color} strokeWidth={2.1} />;
  if (mode === 'auto') return <SunMoon size={size} color={color} strokeWidth={2.1} />;
  if (mode === 'cream') return <Palette size={size} color={color} strokeWidth={2.1} />;
  return <Sun size={size} color={color} strokeWidth={2.1} />;
}

export function ThemeButton() {
  const { mode, colors, setMode } = useTheme();
  const [open, setOpen] = useState(false);

  const handleOpen = () => {
    void triggerLightHaptic();
    setOpen(true);
  };

  const handleSelect = (next: ThemeMode) => {
    void triggerSelectionHaptic();
    setMode(next);
    setOpen(false);
  };

  return (
    <>
      <Pressable
        onPress={handleOpen}
        accessibilityRole="button"
        accessibilityLabel={`Theme badlo, abhi ${THEME_LABELS[mode].title}`}
        style={({ pressed }) => [
          styles.button,
          {
            backgroundColor: colors.card,
            borderColor: colors.line,
            opacity: pressed ? 0.78 : 1,
          },
        ]}
      >
        <ModeIcon mode={mode} color={colors.accent} size={20} />
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable
          style={[styles.backdrop, { backgroundColor: colors.veil }]}
          onPress={() => setOpen(false)}
        >
          <Pressable
            style={[styles.menuCard, { backgroundColor: colors.card, borderColor: colors.line }]}
            onPress={() => {}}
          >
            <Text style={[styles.menuTitle, { color: colors.ink }]}>Theme chuno</Text>
            <Text style={[styles.menuSubtitle, { color: colors.mute }]}>
              Pasand save rahegi restart ke baad bhi
            </Text>

            <View style={styles.optionsList}>
              {THEME_MODES.map((item) => {
                const selected = item === mode;
                const info = THEME_LABELS[item];
                return (
                  <Pressable
                    key={item}
                    onPress={() => handleSelect(item)}
                    accessibilityRole="menuitem"
                    accessibilityState={{ selected }}
                    style={({ pressed }) => [
                      styles.optionRow,
                      {
                        backgroundColor: selected ? colors.accentTint : colors.bg,
                        opacity: pressed ? 0.85 : 1,
                      },
                    ]}
                  >
                    <View style={styles.optionLeft}>
                      <ModeIcon
                        mode={item}
                        color={selected ? colors.accent : colors.ink}
                        size={18}
                      />
                      <View style={styles.optionTextWrap}>
                        <Text style={[styles.optionTitle, { color: colors.ink }]}>
                          {info.title}
                        </Text>
                        <Text style={[styles.optionSub, { color: colors.mute }]}>
                          {info.subtitle}
                        </Text>
                      </View>
                    </View>
                    {selected ? <Check size={18} color={colors.accent} strokeWidth={2.5} /> : null}
                  </Pressable>
                );
              })}
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  button: {
    width: spacing.minTouchTarget,
    height: spacing.minTouchTarget,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  menuCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: radius.cardLg,
    borderWidth: 1,
    padding: spacing.xl,
  },
  menuTitle: {
    ...typography.title2,
  },
  menuSubtitle: {
    ...typography.caption,
    marginTop: spacing.xs,
    marginBottom: spacing.lg,
  },
  optionsList: {
    gap: spacing.sm,
  },
  optionRow: {
    minHeight: spacing.minTouchTarget + 8,
    borderRadius: radius.row,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  optionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    flex: 1,
  },
  optionTextWrap: {
    flex: 1,
  },
  optionTitle: {
    ...typography.bodyStrong,
  },
  optionSub: {
    ...typography.caption,
    marginTop: 2,
  },
});
