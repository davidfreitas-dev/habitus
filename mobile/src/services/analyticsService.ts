import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';

/**
 * Privacy-first Analytics service (zero PII per LGPD).
 * Uses an Adapter Registry so native providers (Firebase, PostHog, etc.) can be
 * plugged in at bootstrap without coupling app code or unit tests.
 */
const CONSENT_STORAGE_KEY = 'privacy:analytics_consent';
const SAFE_EVENT_NAME_PATTERN = /^[a-z][a-z0-9_]{0,39}$/;
const SAFE_PARAM_KEY_PATTERN = /^[a-z][a-z0-9_]{0,39}$/;

const BLOCKED_PII_KEYS = new Set([
  'email',
  'user_email',
  'name',
  'display_name',
  'user_name',
  'uid',
  'user_id',
  'photo',
  'photo_url',
  'title',
  'habit_title',
  'password',
  'token',
  'access_token',
  'refresh_token',
]);

export type AnalyticsParamValue = string | number | boolean;
export type AnalyticsEventParams = Record<string, AnalyticsParamValue>;

export interface AnalyticsReporter {
  logEvent(name: string, params?: AnalyticsEventParams): Promise<void>;
  setCurrentScreen(screenName: string): Promise<void>;
}

export type AnalyticsEvent =
  | { name: 'habit_created'; params?: { weekDaysCount: number; hasReminder: boolean } }
  | { name: 'habit_updated'; params?: { habitId: number | string; hasReminder: boolean } }
  | { name: 'habit_deleted'; params?: { habitId: number | string } }
  | { name: 'habit_toggled'; params?: { habitId: number | string; date: string } }
  | { name: 'habit_toggled_offline'; params?: { habitId: number | string; date: string } }
  | { name: 'habit_toggled_offline_fallback'; params?: { habitId: number | string; date: string } }
  | { name: 'offline_sync_completed'; params?: { syncedCount: number; failedCount: number } }
  | { name: 'streak_achieved'; params?: { count: number } }
  | { name: 'screen_view'; params?: { screenName: string } }
  | { name: 'onboarding_reset' };

let cachedConsent: boolean | null = null;
let nativeReporter: AnalyticsReporter | null = null;

export function registerNativeAnalyticsReporter(reporter: AnalyticsReporter | null): void {
  nativeReporter = reporter;
}

function normalizeParamKey(rawKey: string): string {
  return rawKey
    .trim()
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .toLowerCase();
}

export function sanitizeAnalyticsParams(
  params?: Record<string, unknown>,
): AnalyticsEventParams | undefined {
  if (!params) {
    return undefined;
  }

  const sanitized: AnalyticsEventParams = {};

  for (const [rawKey, rawValue] of Object.entries(params)) {
    const key = normalizeParamKey(rawKey);
    if (!SAFE_PARAM_KEY_PATTERN.test(key) || BLOCKED_PII_KEYS.has(key)) {
      continue;
    }

    if (typeof rawValue === 'string') {
      sanitized[key] = rawValue.trim().slice(0, 100);
    } else if (typeof rawValue === 'number' && Number.isFinite(rawValue)) {
      sanitized[key] = rawValue;
    } else if (typeof rawValue === 'boolean') {
      sanitized[key] = rawValue;
    }
  }

  return Object.keys(sanitized).length > 0 ? sanitized : undefined;
}

export const analyticsService = {
  async getConsent(): Promise<boolean> {
    if (cachedConsent !== null) {
      return cachedConsent;
    }

    try {
      const { value } = await Preferences.get({ key: CONSENT_STORAGE_KEY });
      // Por padrão, telemetria anônima inicia ativa até que o usuário opte por desativar (opt-out LGPD)
      cachedConsent = value === null ? true : value === 'true';
      return cachedConsent;
    } catch {
      return false;
    }
  },

  async setConsent(enabled: boolean): Promise<void> {
    cachedConsent = enabled;
    try {
      await Preferences.set({
        key: CONSENT_STORAGE_KEY,
        value: String(enabled),
      });
    } catch (err) {
      console.warn('[Analytics] Falha ao salvar preferência de consentimento:', err);
    }
  },

  async logEvent(event: AnalyticsEvent): Promise<void> {
    try {
      const hasConsent = await this.getConsent();
      if (!hasConsent) return;

      const normalizedName = event.name.trim().toLowerCase();
      if (!SAFE_EVENT_NAME_PATTERN.test(normalizedName)) {
        return;
      }

      const rawParams = 'params' in event ? (event.params as Record<string, unknown> | undefined) : undefined;
      const sanitizedParams = sanitizeAnalyticsParams(rawParams);

      if (Capacitor.isNativePlatform() && nativeReporter) {
        await nativeReporter.logEvent(normalizedName, sanitizedParams);
        return;
      }

      if (import.meta.env.DEV) {
        console.info(`[Analytics: ${normalizedName}]`, sanitizedParams ?? {});
      }
    } catch {
      // Isolamento de erros: falhas analíticas nunca devem impactar a experiência do usuário
    }
  },

  async trackScreenView(screenName: string): Promise<void> {
    try {
      const hasConsent = await this.getConsent();
      if (!hasConsent) return;

      const safeScreen = screenName.trim().slice(0, 64);
      if (!safeScreen) {
        return;
      }

      if (Capacitor.isNativePlatform() && nativeReporter) {
        await nativeReporter.setCurrentScreen(safeScreen);
        return;
      }

      if (import.meta.env.DEV) {
        console.info('[Analytics: screen_view]', { screen_name: safeScreen });
      }
    } catch {
      // Isolamento de erros: falhas analíticas nunca devem impactar a experiência do usuário
    }
  },
};
