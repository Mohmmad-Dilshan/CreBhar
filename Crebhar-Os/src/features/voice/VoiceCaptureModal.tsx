import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from 'expo-speech-recognition';
import { Check, Mic, Square, X } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { radius, spacing, typography, useTheme } from '@/core/theme';
import { triggerLightHaptic } from '@/core/utils/haptics';

import { parseVoiceTranscript, type VoiceParsedSuggestion } from './parser';

export type SpeechLang = 'hi-IN' | 'en-IN';

interface VoiceCaptureModalProps {
  visible: boolean;
  onClose: () => void;
  onConfirm: (suggestion: VoiceParsedSuggestion) => Promise<void> | void;
}

export function VoiceCaptureModal({ visible, onClose, onConfirm }: VoiceCaptureModalProps) {
  const { colors } = useTheme();
  const [lang, setLang] = useState<SpeechLang>('hi-IN');
  const [recognizing, setRecognizing] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [statusError, setStatusError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useSpeechRecognitionEvent('start', () => {
    setRecognizing(true);
    setStatusError(null);
  });

  useSpeechRecognitionEvent('end', () => {
    setRecognizing(false);
  });

  useSpeechRecognitionEvent('result', (event) => {
    const first = event.results[0]?.transcript;
    if (first) {
      setTranscript(first);
    }
  });

  useSpeechRecognitionEvent('error', (event) => {
    setRecognizing(false);
    setStatusError(event.message || 'Voice recognize nahi ho paya — niche type bhi kar sakte ho.');
  });

  const suggestion = useMemo(
    () => (transcript.trim() ? parseVoiceTranscript(transcript) : null),
    [transcript]
  );

  const handleToggleListening = async () => {
    void triggerLightHaptic();
    if (recognizing) {
      try {
        ExpoSpeechRecognitionModule.stop();
      } catch {
        // Ignore stop errors
      }
      setRecognizing(false);
      return;
    }
    setStatusError(null);
    try {
      const perm = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
      if (!perm.granted) {
        setStatusError('Allow microphone permission or type below.');
        return;
      }
      if (!ExpoSpeechRecognitionModule.isRecognitionAvailable()) {
        setStatusError('Speech recognition is unavailable on this device — type below.');
        return;
      }
      ExpoSpeechRecognitionModule.start({
        lang,
        interimResults: true,
        maxAlternatives: 1,
        continuous: false,
      });
    } catch {
      setRecognizing(false);
      setStatusError('Voice input is unavailable right now — type below.');
    }
  };

  const handleClose = () => {
    if (recognizing) {
      try {
        ExpoSpeechRecognitionModule.abort();
      } catch {
        // Ignore abort errors
      }
      setRecognizing(false);
    }
    setTranscript('');
    setStatusError(null);
    onClose();
  };

  const handleConfirm = async () => {
    if (!suggestion || saving) return;
    setSaving(true);
    try {
      await onConfirm(suggestion);
      handleClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      animationType="fade"
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={[styles.backdrop, { backgroundColor: colors.veil }]}
      >
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
          <View style={styles.rowBetween}>
            <Text style={[styles.title, { color: colors.ink }]}>Bolo aur Add Karo</Text>
            <Pressable onPress={handleClose} hitSlop={8}>
              <X size={20} color={colors.ink} />
            </Pressable>
          </View>

          {/* Language Toggle */}
          <View style={styles.langRow}>
            {(['hi-IN', 'en-IN'] as const).map((l) => (
              <Pressable
                key={l}
                onPress={() => setLang(l)}
                style={[
                  styles.langChip,
                  {
                    backgroundColor: lang === l ? colors.accent : colors.bg,
                    borderColor: colors.line,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.captionStrong,
                    { color: lang === l ? colors.onAccent : colors.ink },
                  ]}
                >
                  {l === 'hi-IN' ? 'Hinglish (hi-IN)' : 'English (en-IN)'}
                </Text>
              </Pressable>
            ))}
          </View>

          <Pressable
            onPress={() => void handleToggleListening()}
            style={[styles.micBtn, { backgroundColor: recognizing ? colors.bad : colors.accent }]}
          >
            {recognizing ? (
              <Square size={20} color={colors.onAccent} />
            ) : (
              <Mic size={22} color={colors.onAccent} />
            )}
            <Text style={[styles.bodyStrong, { color: colors.onAccent }]}>
              {recognizing ? 'Listening... Tap to Stop' : 'Mic Dabao aur Bolo'}
            </Text>
          </Pressable>

          {statusError ? (
            <Text style={[styles.caption, { color: colors.bad }]}>{statusError}</Text>
          ) : null}

          <TextInput
            value={transcript}
            onChangeText={setTranscript}
            placeholder='Example: "Kal subah 9 baje dentist" ya "Kharcha 150 lunch" ya "Focus 25 min"'
            placeholderTextColor={colors.mute}
            multiline
            style={[
              styles.input,
              { color: colors.ink, borderColor: colors.line, backgroundColor: colors.bg },
            ]}
          />

          {/* Confirm Card Preview */}
          {suggestion ? (
            <View
              style={[styles.previewCard, { backgroundColor: colors.bg, borderColor: colors.line }]}
            >
              <Text style={[styles.captionStrong, { color: colors.accent }]}>
                Confirm Action: {suggestion.kind.toUpperCase()}
              </Text>
              {suggestion.kind === 'task' && suggestion.taskSuggestion ? (
                <Text style={[styles.body, { color: colors.ink }]}>
                  Task: {suggestion.taskSuggestion.title} ({suggestion.taskSuggestion.dayChoice},{' '}
                  {suggestion.taskSuggestion.timeHHMM}
                  {suggestion.taskSuggestion.alarmOn ? ', Alarm ON' : ''})
                </Text>
              ) : null}
              {suggestion.kind === 'focus' ? (
                <Text style={[styles.body, { color: colors.ink }]}>
                  Start Focus Timer: {suggestion.focusMinutes} minutes
                </Text>
              ) : null}
              {suggestion.kind === 'money' ? (
                <Text style={[styles.body, { color: colors.ink }]}>
                  Log Expense: ₹{suggestion.moneyAmountRupees} · {suggestion.moneyNote}
                </Text>
              ) : null}
            </View>
          ) : null}

          <Pressable
            disabled={!suggestion || saving}
            onPress={() => void handleConfirm()}
            style={[
              styles.confirmBtn,
              {
                backgroundColor: colors.ok,
                opacity: suggestion && !saving ? 1 : 0.45,
              },
            ]}
          >
            <Check size={18} color={colors.onAccent} />
            <Text style={[styles.bodyStrong, { color: colors.onAccent }]}>
              Confirm &amp; Execute
            </Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'center', padding: spacing.lg },
  card: {
    borderRadius: radius.cardLg,
    borderWidth: 1,
    padding: spacing.lg,
    gap: spacing.md,
  },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { ...typography.title2 },
  langRow: { flexDirection: 'row', gap: spacing.xs },
  langChip: {
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
  },
  micBtn: {
    minHeight: 50,
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  input: {
    minHeight: 74,
    borderWidth: 1,
    borderRadius: radius.sm,
    padding: spacing.md,
    textAlignVertical: 'top',
    ...typography.body,
  },
  previewCard: {
    borderWidth: 1,
    borderRadius: radius.sm,
    padding: spacing.md,
    gap: 4,
  },
  confirmBtn: {
    minHeight: 46,
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  body: { ...typography.body },
  bodyStrong: { ...typography.bodyStrong },
  caption: { ...typography.caption },
  captionStrong: { ...typography.caption, fontWeight: '600' },
});
