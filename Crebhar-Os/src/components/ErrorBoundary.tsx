import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { palettes, radius, spacing, typography } from '@/core/theme';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  override state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'Anjaan error aayi',
    };
  }

  override componentDidCatch(_error: Error, _info: ErrorInfo): void {
    // Kept local-only; never log sensitive user state.
  }

  handleRetry = () => {
    this.setState({ hasError: false, message: '' });
  };

  override render() {
    if (this.state.hasError) {
      const c = palettes.light;
      return (
        <View style={[styles.root, { backgroundColor: c.bg }]}>
          <View style={[styles.card, { backgroundColor: c.card }]}>
            <Text style={[styles.title, { color: c.ink }]}>Kuch gadbad ho gayi</Text>
            <Text style={[styles.body, { color: c.mute }]}>
              App dobara try karne ke liye neeche dabao: {this.state.message}
            </Text>
            <Pressable
              onPress={this.handleRetry}
              style={[styles.button, { backgroundColor: c.accent }]}
            >
              <Text style={[styles.buttonText, { color: c.onAccent }]}>Dobara chalao</Text>
            </Pressable>
          </View>
        </View>
      );
    }
    return this.props.children;
  }
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    borderRadius: radius.card,
    padding: spacing.xl,
    gap: spacing.md,
  },
  title: {
    ...typography.title2,
  },
  body: {
    ...typography.body,
  },
  button: {
    minHeight: spacing.minTouchTarget,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.sm,
  },
  buttonText: {
    ...typography.bodyStrong,
  },
});
