import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';
import {
  analyticsService,
  registerNativeAnalyticsReporter,
  sanitizeAnalyticsParams,
  type AnalyticsReporter,
} from '@/services/analyticsService';

vi.mock('@capacitor/core', () => ({
  Capacitor: {
    isNativePlatform: vi.fn(),
  },
}));

vi.mock('@capacitor/preferences', () => ({
  Preferences: {
    get: vi.fn(),
    set: vi.fn(),
  },
}));

describe('analyticsService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    registerNativeAnalyticsReporter(null);
    vi.mocked(Capacitor.isNativePlatform).mockReturnValue(false);
  });

  afterEach(() => {
    registerNativeAnalyticsReporter(null);
  });

  it('defaults to true when consent has not been set yet', async () => {
    vi.mocked(Preferences.get).mockResolvedValue({ value: null });

    await analyticsService.setConsent(true);
    const consent = await analyticsService.getConsent();

    expect(consent).toBe(true);
  });

  it('persists consent toggle in Capacitor Preferences', async () => {
    await analyticsService.setConsent(false);

    expect(Preferences.set).toHaveBeenCalledWith({
      key: 'privacy:analytics_consent',
      value: 'false',
    });

    const consent = await analyticsService.getConsent();
    expect(consent).toBe(false);
  });

  it('does not log events when consent is false', async () => {
    await analyticsService.setConsent(false);
    const consoleSpy = vi.spyOn(console, 'info');

    await analyticsService.logEvent({
      name: 'habit_toggled',
      params: { habitId: 1, date: '2026-11-17' },
    });

    expect(consoleSpy).not.toHaveBeenCalled();
    consoleSpy.mockRestore();
  });

  it('sanitizes params to snake_case and strips blocked PII keys', () => {
    const sanitized = sanitizeAnalyticsParams({
      weekDaysCount: 5,
      hasReminder: true,
      email: 'user@example.com',
      userEmail: 'user@example.com',
      habitTitle: 'Tomar remédio controlado',
      refreshToken: 'secret-jwt',
      invalidNumber: Number.NaN,
    });

    expect(sanitized).toEqual({
      week_days_count: 5,
      has_reminder: true,
    });
  });

  it('forwards sanitized events and screen views to native reporter when consent is true', async () => {
    vi.mocked(Capacitor.isNativePlatform).mockReturnValue(true);
    await analyticsService.setConsent(true);

    const reporter: AnalyticsReporter = {
      logEvent: vi.fn().mockResolvedValue(undefined),
      setCurrentScreen: vi.fn().mockResolvedValue(undefined),
    };
    registerNativeAnalyticsReporter(reporter);

    await analyticsService.logEvent({
      name: 'habit_created',
      params: { weekDaysCount: 3, hasReminder: true },
    });
    await analyticsService.trackScreenView('home');

    expect(reporter.logEvent).toHaveBeenCalledWith('habit_created', {
      week_days_count: 3,
      has_reminder: true,
    });
    expect(reporter.setCurrentScreen).toHaveBeenCalledWith('home');
  });

  it('logs events safely in DEV when consent is true and no native reporter is registered', async () => {
    await analyticsService.setConsent(true);
    const consoleSpy = vi.spyOn(console, 'info').mockImplementation(() => {});

    await analyticsService.logEvent({
      name: 'onboarding_reset',
    });

    expect(consoleSpy).toHaveBeenCalledWith('[Analytics: onboarding_reset]', {});
    consoleSpy.mockRestore();
  });
});
