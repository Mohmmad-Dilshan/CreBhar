import {
  formatLlmNetworkError,
  inferProviderFromKey,
  mapLlmHttpError,
} from '../src/features/agent/llmClient';
import {
  resolveAlarmChannelId,
  resolveReminderChannelId,
} from '../src/core/notifications/constants';
import { isHapticsEnabledRuntime, setHapticsEnabledRuntime } from '../src/core/utils/haptics';

describe('v3.2.0 reliability upgrades', () => {
  it('infers AI provider cleanly from common API key prefixes', () => {
    expect(inferProviderFromKey('AIzaSyFakeKey123')).toBe('gemini');
    expect(inferProviderFromKey('gsk_fakeKey123')).toBe('groq');
    expect(inferProviderFromKey('sk-or-v1-fake')).toBe('openrouter');
    expect(inferProviderFromKey('sk-proj-fake')).toBe('openai');
    expect(inferProviderFromKey('custom-token')).toBeNull();
  });

  it('maps HTTP and network errors into actionable user messages', () => {
    expect(mapLlmHttpError(401)).toContain('401');
    expect(mapLlmHttpError(403)).toContain('403');
    expect(mapLlmHttpError(429)).toContain('429');
    expect(mapLlmHttpError(503)).toContain('503');

    const abortErr = new Error('aborted');
    abortErr.name = 'AbortError';
    expect(formatLlmNetworkError(abortErr)).toContain('timed out');
    expect(formatLlmNetworkError(new Error('Network request failed'))).toContain('No internet');
  });

  it('generates distinct versioned Android channel IDs when alarm sound or vibration changes', () => {
    const c1 = resolveAlarmChannelId('alarm', false);
    const c2 = resolveAlarmChannelId('alarm', true);
    const c3 = resolveAlarmChannelId('gentle', false);
    const c4 = resolveAlarmChannelId('silent', false);
    expect(new Set([c1, c2, c3, c4]).size).toBe(4);
    expect(resolveReminderChannelId(false)).not.toBe(resolveReminderChannelId(true));
  });

  it('defaults global touch haptics to OFF unless explicitly enabled', () => {
    setHapticsEnabledRuntime(false);
    expect(isHapticsEnabledRuntime()).toBe(false);
    setHapticsEnabledRuntime(true);
    expect(isHapticsEnabledRuntime()).toBe(true);
    setHapticsEnabledRuntime(false);
  });
});
