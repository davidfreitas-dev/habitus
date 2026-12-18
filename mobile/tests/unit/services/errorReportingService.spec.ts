import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Capacitor } from '@capacitor/core';
import {
  buildSafeExceptionMessage,
  extractSafeErrorCode,
  logCrashBreadcrumb,
  parseSanitizedStacktrace,
  recordNonFatalError,
  registerNativeErrorReporter,
  sanitizeStackFileName,
  setCrashCustomKey,
  type ErrorReporter,
} from '@/services/errorReportingService';

vi.mock('@capacitor/core', () => ({
  Capacitor: {
    isNativePlatform: vi.fn(),
  },
}));

describe('errorReportingService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    registerNativeErrorReporter(null);
    vi.mocked(Capacitor.isNativePlatform).mockReturnValue(false);
  });

  afterEach(() => {
    registerNativeErrorReporter(null);
  });

  it('extracts only safe error codes matching allowlist', () => {
    expect(extractSafeErrorCode({ code: 'auth/invalid-token' })).toBe('auth/invalid-token');
    expect(extractSafeErrorCode({ code: 'ERR_NETWORK' })).toBe('ERR_NETWORK');
    expect(extractSafeErrorCode({ code: 'user@example.com failed' })).toBeNull();
    expect(extractSafeErrorCode(null)).toBeNull();
  });

  it('sanitizes origins, query strings and hashes from stack file names', () => {
    expect(sanitizeStackFileName('https://app.habitus.dev/assets/index-123.js?token=secret#hash'))
      .toBe('assets/index-123.js');
    expect(sanitizeStackFileName('capacitor://localhost/src/stores/habitsStore.ts'))
      .toBe('src/stores/habitsStore.ts');
  });

  it('parses V8 and WebKit stacktraces without leaking origins or query params', () => {
    const error = new Error('sensitive email@test.com');
    error.stack = [
      'Error: sensitive email@test.com',
      '    at toggleHabit (https://localhost/src/stores/habitsStore.ts?jwt=abc:42:10)',
      '    at https://localhost/src/views/Home.vue:15:3',
      'onClick@capacitor://localhost/assets/chunk.js#frag:88:12',
    ].join('\n');

    const frames = parseSanitizedStacktrace(error);

    expect(frames).toEqual([
      { functionName: 'toggleHabit', fileName: 'src/stores/habitsStore.ts', lineNumber: 42 },
      { functionName: '(anonymous)', fileName: 'src/views/Home.vue', lineNumber: 15 },
      { functionName: 'onClick', fileName: 'assets/chunk.js', lineNumber: 88 },
    ]);
  });

  it('never leaks raw error.message in safe exception messages', () => {
    const err = Object.assign(new TypeError('Failed for david@email.com'), { code: 'E_SYNC' });

    const message = buildSafeExceptionMessage('habits:sync', err);

    expect(message).toBe('habits:sync: TypeError (E_SYNC)');
    expect(message).not.toContain('david@email.com');
  });

  it('forwards sanitized exception, breadcrumbs and custom keys to registered native reporter', async () => {
    vi.mocked(Capacitor.isNativePlatform).mockReturnValue(true);

    const reporter: ErrorReporter = {
      recordException: vi.fn().mockResolvedValue(undefined),
      log: vi.fn().mockResolvedValue(undefined),
      setCustomKey: vi.fn().mockResolvedValue(undefined),
    };
    registerNativeErrorReporter(reporter);

    const err = Object.assign(new Error('raw PII secret'), { code: 'HTTP_500' });
    await recordNonFatalError('api:habits', err, { retryCount: 2, offline: true });
    await logCrashBreadcrumb('route:home');
    await setCrashCustomKey('current_route', 'home');

    expect(reporter.recordException).toHaveBeenCalledWith(
      expect.objectContaining({
        message: 'api:habits: Error (HTTP_500)',
        keysAndValues: expect.arrayContaining([
          { key: 'error_context', value: 'api:habits', type: 'string' },
          { key: 'error_code', value: 'HTTP_500', type: 'string' },
          { key: 'retryCount', value: 2, type: 'int' },
          { key: 'offline', value: true, type: 'boolean' },
        ]),
      }),
    );
    expect(reporter.log).toHaveBeenCalledWith('route:home');
    expect(reporter.setCustomKey).toHaveBeenCalledWith('current_route', 'home');
  });

  it('swallows native reporter failures silently', async () => {
    vi.mocked(Capacitor.isNativePlatform).mockReturnValue(true);

    const failingReporter: ErrorReporter = {
      recordException: vi.fn().mockRejectedValue(new Error('plugin crashed')),
      log: vi.fn().mockRejectedValue(new Error('plugin crashed')),
      setCustomKey: vi.fn().mockRejectedValue(new Error('plugin crashed')),
    };
    registerNativeErrorReporter(failingReporter);

    await expect(recordNonFatalError('test', new Error('boom'))).resolves.toBeUndefined();
    await expect(logCrashBreadcrumb('route:test')).resolves.toBeUndefined();
    await expect(setCrashCustomKey('k', 'v')).resolves.toBeUndefined();
  });
});
