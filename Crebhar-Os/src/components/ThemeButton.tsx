import { Check, Eclipse, Moon, Palette, Sun, SunMoon } from 'lucide-react-native';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { useI18n } from '@/core/i18n';
import { palettes, radius, spacing, THEME_MODES, typography, useTheme } from '@/core/theme';
import type { ThemeMode } from '@/core/theme';
import { triggerLightHaptic, triggerSelectionHaptic } from '@/core/utils/haptics';

function ModeIcon({ mode, color, size = 20 }: { mode: ThemeMode; color: string; size?: number }) {
  if (mode === 'midnight') return <Eclipse size={size} color={color} strokeWidth={2.1} />;
  if (mode === 'dark') return <Moon size={size} color={color} strokeWidth={2.1} />;
  if (mode === 'auto') return <SunMoon size={size} color={color} strokeWidth={2.1} />;
  if (mode === 'cream') return <Palette size={size} color={color} strokeWidth={2.1} />;
  return <Sun size={size} color={color} strokeWidth={2.1} />;
}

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

export function ThemeButton() {
  const { mode, colors, setMode } = useTheme();
  const { t } = useI18n();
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
        accessibilityLabel={`${t('settings_section_theme')}: ${t(THEME_TITLE_KEY[mode])}`}
        style={({ pressed }) => [
          styles.button,
          {
            backgroundColor: colors.card,
            borderColor: colors.line,
            opacity: pressed ? 0.78 : 1,
          },
        ]}
      >
        <ModeIcon mode={mode} color={colors.accent} size={18} />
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
            <Text style={[styles.menuTitle, { color: colors.ink }]}>
              {t('settings_section_theme')}
            </Text>

            <View style={styles.optionsList}>
              {THEME_MODES.map((item) => {
                const selected = item === mode;
                const swatchBg = item === 'auto' ? colors.accent : palettes[item].bg;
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
                      <View
                        style={[
                          styles.swatch,
                          { backgroundColor: swatchBg, borderColor: colors.line },
                        ]}
                      >
                        <ModeIcon
                          mode={item}
                          color={item === 'auto' ? colors.onAccent : palettes[item].accent}
                          size={15}
                        />
                      </View>
                      <View style={styles.optionTextWrap}>
                        <Text style={[styles.optionTitle, { color: colors.ink }]}>
                          {t(THEME_TITLE_KEY[item])}
                        </Text>
                        <Text style={[styles.optionSub, { color: colors.mute }]}>
                          {t(THEME_SUB_KEY[item])}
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
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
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
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.xl,
  },
  menuTitle: {
    ...typography.title2,
    marginBottom: spacing.md,
  },
  optionsList: {
    gap: spacing.sm,
  },
  optionRow: {
    minHeight: spacing.minTouchTarget + 8,
    borderRadius: radius.row,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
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
  swatch: {
    width: 32,
    height: 32,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionTextWrap: {
    flex: 1,
  },
  optionTitle: {
    ...typography.bodyStrong,
  },
  optionSub: {
    ...typography.caption,
    marginTop: 1,
  },
});
