import { useRouter } from 'expo-router';
import { ChevronLeft, ChevronRight, X } from 'lucide-react-native';
import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useI18n } from '@/core/i18n';
import { radius, spacing, typography, useTheme } from '@/core/theme';
import { triggerLightHaptic } from '@/core/utils/haptics';

interface AppHeaderProps {
  title: string;
  subtitle?: string;
  showBack?: boolean;
  backLabel?: string;
  onBack?: () => void;
  rightSlot?: ReactNode;
}

export function AppHeader({
  title,
  subtitle,
  showBack = true,
  backLabel,
  onBack,
  rightSlot,
}: AppHeaderProps) {
  const { colors } = useTheme();
  const router = useRouter();

  const handleBack = () => {
    void triggerLightHaptic();
    if (onBack) {
      onBack();
    } else {
      router.back();
    }
  };

  return (
    <View style={styles.headerWrap}>
      {showBack ? (
        <View style={styles.navBarRow}>
          <Pressable
            onPress={handleBack}
            accessibilityRole="button"
            accessibilityLabel="Back"
            hitSlop={10}
            style={({ pressed }) => [styles.backPill, { opacity: pressed ? 0.6 : 1 }]}
          >
            <ChevronLeft size={22} color={colors.accent} strokeWidth={2.3} />
            {backLabel ? (
              <Text style={[styles.backText, { color: colors.accent }]}>{backLabel}</Text>
            ) : null}
          </Pressable>
          {rightSlot ? <View style={styles.rightRow}>{rightSlot}</View> : null}
        </View>
      ) : null}

      <View style={styles.titleRow}>
        <View style={styles.flexOne}>
          {subtitle ? (
            <Text style={[styles.subtitle, { color: colors.mute }]} numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
          <Text style={[styles.largeTitle, { color: colors.ink }]} numberOfLines={2}>
            {title}
          </Text>
        </View>
        {!showBack && rightSlot ? <View style={styles.rightRow}>{rightSlot}</View> : null}
      </View>
    </View>
  );
}

export function GroupedSection({
  title,
  footer,
  children,
}: {
  title?: string;
  footer?: string;
  children: ReactNode;
}) {
  const { colors } = useTheme();
  return (
    <View style={styles.groupWrap}>
      {title ? (
        <Text style={[styles.groupTitle, { color: colors.mute }]}>{title.toUpperCase()}</Text>
      ) : null}
      <View style={[styles.groupCard, { backgroundColor: colors.card, borderColor: colors.line }]}>
        {children}
      </View>
      {footer ? <Text style={[styles.groupFooter, { color: colors.mute }]}>{footer}</Text> : null}
    </View>
  );
}

export function IconSquircle({
  bg,
  children,
  size = 34,
}: {
  bg: string;
  children: ReactNode;
  size?: number;
}) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.28),
        backgroundColor: bg,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {children}
    </View>
  );
}

interface ListRowProps {
  icon?: ReactNode;
  iconBg?: string;
  title: string;
  subtitle?: string;
  rightText?: string;
  rightSlot?: ReactNode;
  showChevron?: boolean;
  showDivider?: boolean;
  destructive?: boolean;
  onPress?: () => void;
}

export function ListRow({
  icon,
  iconBg,
  title,
  subtitle,
  rightText,
  rightSlot,
  showChevron = false,
  showDivider = true,
  destructive = false,
  onPress,
}: ListRowProps) {
  const { colors } = useTheme();

  const content = (
    <View style={styles.rowInner}>
      {icon ? <IconSquircle bg={iconBg ?? colors.accentTint}>{icon}</IconSquircle> : null}
      <View
        style={[
          styles.rowBody,
          showDivider && {
            borderBottomColor: colors.line,
            borderBottomWidth: StyleSheet.hairlineWidth,
          },
        ]}
      >
        <View style={styles.flexOne}>
          <Text
            style={[styles.rowTitle, { color: destructive ? colors.bad : colors.ink }]}
            numberOfLines={1}
          >
            {title}
          </Text>
          {subtitle ? (
            <Text style={[styles.rowSub, { color: colors.mute }]} numberOfLines={2}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        {rightText ? (
          <Text style={[styles.rightText, { color: colors.mute }]} numberOfLines={1}>
            {rightText}
          </Text>
        ) : null}
        {rightSlot}
        {showChevron ? <ChevronRight size={18} color={colors.mute} /> : null}
      </View>
    </View>
  );

  if (!onPress) return content;

  return (
    <Pressable
      onPress={() => {
        void triggerLightHaptic();
        onPress();
      }}
      accessibilityRole="button"
      style={({ pressed }) => [
        pressed ? { backgroundColor: colors.cardElevated, opacity: 0.9 } : null,
      ]}
    >
      {content}
    </Pressable>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  ctaLabel,
  onCtaPress,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  ctaLabel?: string;
  onCtaPress?: () => void;
}) {
  const { colors } = useTheme();

  return (
    <View style={[styles.emptyCard, { backgroundColor: colors.card, borderColor: colors.line }]}>
      <IconSquircle bg={colors.accentTint} size={52}>
        {icon}
      </IconSquircle>
      <Text style={[styles.emptyTitle, { color: colors.ink }]}>{title}</Text>
      <Text style={[styles.emptyDesc, { color: colors.mute }]}>{description}</Text>
      {ctaLabel && onCtaPress ? (
        <Pressable
          onPress={() => {
            void triggerLightHaptic();
            onCtaPress();
          }}
          style={({ pressed }) => [
            styles.emptyBtn,
            { backgroundColor: colors.accent, opacity: pressed ? 0.85 : 1 },
          ]}
        >
          <Text style={[styles.emptyBtnText, { color: colors.onAccent }]}>{ctaLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function InlineBanner({
  tone = 'error',
  message,
  onDismiss,
}: {
  tone?: 'error' | 'success' | 'info';
  message: string | null;
  onDismiss?: () => void;
}) {
  const { colors } = useTheme();
  if (!message) return null;
  const fg = tone === 'error' ? colors.bad : tone === 'success' ? colors.ok : colors.accent;

  return (
    <Pressable
      onPress={onDismiss}
      style={[styles.banner, { backgroundColor: colors.card, borderColor: fg }]}
    >
      <Text style={[styles.bannerText, { color: fg }]}>{message}</Text>
      {onDismiss ? <X size={16} color={fg} /> : null}
    </Pressable>
  );
}

export function FormSheet({
  visible,
  title,
  onClose,
  primaryLabel,
  cancelLabel,
  onPrimaryPress,
  primaryDisabled = false,
  primaryDestructive = false,
  errorText,
  children,
}: {
  visible: boolean;
  title: string;
  onClose: () => void;
  primaryLabel?: string;
  cancelLabel?: string;
  onPrimaryPress?: () => void;
  primaryDisabled?: boolean;
  primaryDestructive?: boolean;
  errorText?: string | null;
  children: ReactNode;
}) {
  const { colors } = useTheme();
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const resolvedPrimary = primaryLabel ?? t('common_save');
  const resolvedCancel = cancelLabel ?? t('common_cancel');

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={[styles.sheetBackdrop, { backgroundColor: colors.veil }]}>
        <Pressable style={styles.flexOne} onPress={onClose} />
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.sheetKAV}
        >
          <View
            style={[
              styles.sheetCard,
              {
                backgroundColor: colors.card,
                borderColor: colors.line,
                paddingBottom: Math.max(20, insets.bottom + 14),
              },
            ]}
          >
            <View style={[styles.grabber, { backgroundColor: colors.line }]} />
            <View style={styles.sheetHeader}>
              <Pressable onPress={onClose} hitSlop={8} style={styles.sheetSideBtn}>
                <Text style={[styles.sheetCancel, { color: colors.mute }]}>{resolvedCancel}</Text>
              </Pressable>
              <Text style={[styles.sheetTitle, { color: colors.ink }]} numberOfLines={1}>
                {title}
              </Text>
              {onPrimaryPress ? (
                <Pressable
                  disabled={primaryDisabled}
                  onPress={() => {
                    void triggerLightHaptic();
                    onPrimaryPress();
                  }}
                  hitSlop={8}
                  style={[styles.sheetSideBtn, styles.sheetRight]}
                >
                  <Text
                    style={[
                      styles.sheetSave,
                      {
                        color: primaryDestructive ? colors.bad : colors.accent,
                        opacity: primaryDisabled ? 0.4 : 1,
                      },
                    ]}
                  >
                    {resolvedPrimary}
                  </Text>
                </Pressable>
              ) : (
                <View style={styles.sheetSideBtn} />
              )}
            </View>

            {errorText ? (
              <Text style={[styles.sheetError, { color: colors.bad }]}>{errorText}</Text>
            ) : null}

            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.sheetContent}
              style={styles.sheetScroll}
            >
              {children}
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

export function ConfirmSheet({
  visible,
  title,
  message,
  confirmLabel,
  cancelLabel,
  destructive = true,
  onConfirm,
  onCancel,
}: {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const { colors } = useTheme();
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const resolvedConfirm = confirmLabel ?? (destructive ? t('common_delete') : t('common_confirm'));
  const resolvedCancel = cancelLabel ?? t('common_cancel');

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      animationType="slide"
      onRequestClose={onCancel}
    >
      <View style={[styles.sheetBackdrop, { backgroundColor: colors.veil }]}>
        <Pressable style={styles.flexOne} onPress={onCancel} />
        <View
          style={[
            styles.confirmCard,
            {
              backgroundColor: colors.card,
              borderColor: colors.line,
              paddingBottom: Math.max(20, insets.bottom + 14),
            },
          ]}
        >
          <View style={[styles.grabber, { backgroundColor: colors.line }]} />
          <Text style={[styles.confirmTitle, { color: colors.ink }]}>{title}</Text>
          <Text style={[styles.confirmMsg, { color: colors.mute }]}>{message}</Text>
          <Pressable
            onPress={() => {
              void triggerLightHaptic();
              onConfirm();
            }}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.confirmActionBtn,
              {
                backgroundColor: destructive ? colors.bad : colors.accent,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <Text style={[styles.confirmActionText, { color: colors.onAccent }]}>
              {resolvedConfirm}
            </Text>
          </Pressable>
          <Pressable
            onPress={onCancel}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.confirmCancelBtn,
              { backgroundColor: colors.bg, opacity: pressed ? 0.85 : 1 },
            ]}
          >
            <Text style={[styles.confirmCancelText, { color: colors.ink }]}>{resolvedCancel}</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  headerWrap: {
    marginBottom: spacing.lg,
    gap: 2,
  },
  navBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 40,
    marginBottom: 4,
  },
  backPill: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: -6,
    minHeight: 38,
    paddingRight: spacing.sm,
  },
  backText: {
    ...typography.bodyStrong,
    marginLeft: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  flexOne: { flex: 1 },
  subtitle: {
    ...typography.caption,
    marginBottom: 2,
  },
  largeTitle: {
    ...typography.largeTitle,
  },
  rightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  groupWrap: {
    marginBottom: spacing.lg,
  },
  groupTitle: {
    ...typography.section,
    marginLeft: spacing.md,
    marginBottom: 6,
  },
  groupCard: {
    borderRadius: radius.card,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  groupFooter: {
    ...typography.caption,
    marginLeft: spacing.md,
    marginTop: 6,
  },
  rowInner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: spacing.md,
    gap: spacing.md,
    minHeight: 54,
  },
  rowBody: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    paddingRight: spacing.md,
    gap: spacing.sm,
    minHeight: 54,
  },
  rowTitle: {
    ...typography.body,
    fontWeight: '500',
  },
  rowSub: {
    ...typography.caption,
    marginTop: 1,
  },
  rightText: {
    ...typography.caption,
    maxWidth: 110,
  },
  emptyCard: {
    borderRadius: radius.card,
    borderWidth: StyleSheet.hairlineWidth,
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.xl,
    alignItems: 'center',
    gap: spacing.sm,
    marginVertical: spacing.sm,
  },
  emptyTitle: {
    ...typography.title2,
    textAlign: 'center',
    marginTop: 2,
  },
  emptyDesc: {
    ...typography.caption,
    textAlign: 'center',
    maxWidth: 290,
  },
  emptyBtn: {
    marginTop: spacing.xs,
    minHeight: 42,
    paddingHorizontal: spacing.xl,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyBtnText: {
    ...typography.bodyStrong,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginBottom: spacing.md,
  },
  bannerText: {
    ...typography.caption,
    fontWeight: '600',
    flex: 1,
  },
  sheetBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheetKAV: {
    width: '100%',
    maxHeight: '88%',
  },
  sheetCard: {
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.lg,
    paddingTop: 10,
  },
  grabber: {
    alignSelf: 'center',
    width: 38,
    height: 5,
    borderRadius: 99,
    marginBottom: 10,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 40,
    marginBottom: spacing.sm,
  },
  sheetSideBtn: {
    minWidth: 68,
    minHeight: 44,
    justifyContent: 'center',
  },
  sheetRight: {
    alignItems: 'flex-end',
  },
  sheetTitle: {
    ...typography.bodyStrong,
    flex: 1,
    textAlign: 'center',
  },
  sheetCancel: {
    ...typography.body,
  },
  sheetSave: {
    ...typography.bodyStrong,
  },
  sheetError: {
    ...typography.caption,
    fontWeight: '600',
    marginBottom: spacing.xs,
    textAlign: 'center',
  },
  sheetScroll: {
    flexShrink: 1,
  },
  sheetContent: {
    gap: spacing.sm,
    paddingBottom: spacing.md,
  },
  confirmCard: {
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.xl,
    paddingTop: 10,
    gap: spacing.sm,
  },
  confirmTitle: {
    ...typography.title2,
    textAlign: 'center',
    marginTop: spacing.xs,
  },
  confirmMsg: {
    ...typography.body,
    textAlign: 'center',
    marginBottom: spacing.xs,
  },
  confirmActionBtn: {
    minHeight: 50,
    borderRadius: radius.row,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmActionText: {
    ...typography.bodyStrong,
  },
  confirmCancelBtn: {
    minHeight: 48,
    borderRadius: radius.row,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmCancelText: {
    ...typography.bodyStrong,
  },
});
