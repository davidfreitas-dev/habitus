import { Capacitor } from '@capacitor/core';

/**
 * Native error/crash reporting adapter (zero PII allowed per LGPD).
 * On Web/Test environments or before a provider is registered, this safely acts
 * as a no-op (with structured warnings in DEV).
 */
export interface ErrorStackFrame {
  fileName?: string;
  functionName?: string;
  lineNumber?: number;
}

export interface ErrorCustomKey {
  key: string;
  value: string | number | boolean;
  type: 'string' | 'long' | 'double' | 'boolean' | 'int' | 'float';
}

export interface ErrorExceptionPayload {
  message: string;
  stacktrace?: ErrorStackFrame[];
  keysAndValues?: ErrorCustomKey[];
}

export interface ErrorReporter {
  recordException(payload: ErrorExceptionPayload): Promise<void>;
  log(message: string): Promise<void>;
  setCustomKey(key: string, value: string | number | boolean): Promise<void>;
}

const SAFE_ERROR_CODE_PATTERN = /^[a-zA-Z0-9_./-]{1,64}$/;
const V8_FRAME_WITH_FN = /^\s*at\s+(?:async\s+)?([^\s(]+)\s+\((.+?):(\d+)(?::\d+)?\)\s*$/;
const V8_FRAME_ANONYMOUS = /^\s*at\s+(?:async\s+)?(.+?):(\d+)(?::\d+)?\s*$/;
const WEBKIT_FRAME = /^\s*([^@]*)@(.+?):(\d+)(?::\d+)?\s*$/;

let nativeReporter: ErrorReporter | null = null;

export function registerNativeErrorReporter(reporter: ErrorReporter | null): void {
  nativeReporter = reporter;
}

export function extractSafeErrorCode(error: unknown): string | null {
  if (typeof error !== 'object' || error === null || !('code' in error)) {
    return null;
  }

  const rawCode = (error as { code?: unknown }).code;
  if (typeof rawCode !== 'string') {
    return null;
  }

  const trimmed = rawCode.trim();
  return SAFE_ERROR_CODE_PATTERN.test(trimmed) ? trimmed : null;
}

export function sanitizeStackFileName(rawFile: string): string {
  const withoutQueryOrHash = rawFile.trim().split(/[?#]/)[0] ?? '';
  const withoutOrigin = withoutQueryOrHash
    .replace(/^[a-zA-Z][a-zA-Z\d+.-]*:\/\/[^/]+\/?/, '')
    .replace(/^\/+/, '');
  const safePath = withoutOrigin || 'unknown';
  return safePath.length > 120 ? safePath.slice(-120) : safePath;
}

export function parseSanitizedStacktrace(
  error: unknown,
  maxFrames = 15,
): ErrorStackFrame[] {
  if (!(error instanceof Error) || typeof error.stack !== 'string') {
    return [];
  }

  const frames: ErrorStackFrame[] = [];
  const lines = error.stack.split('\n');

  for (const line of lines) {
    if (frames.length >= maxFrames) {
      break;
    }

    const v8WithFn = V8_FRAME_WITH_FN.exec(line);
    if (v8WithFn) {
      const lineNumber = Number.parseInt(v8WithFn[3], 10);
      frames.push({
        functionName: v8WithFn[1].slice(0, 80),
        fileName: sanitizeStackFileName(v8WithFn[2]),
        lineNumber: Number.isNaN(lineNumber) ? undefined : lineNumber,
      });
      continue;
    }

    const v8Anon = V8_FRAME_ANONYMOUS.exec(line);
    if (v8Anon) {
      const lineNumber = Number.parseInt(v8Anon[2], 10);
      frames.push({
        functionName: '(anonymous)',
        fileName: sanitizeStackFileName(v8Anon[1]),
        lineNumber: Number.isNaN(lineNumber) ? undefined : lineNumber,
      });
      continue;
    }

    const webKit = WEBKIT_FRAME.exec(line);
    if (webKit) {
      const lineNumber = Number.parseInt(webKit[3], 10);
      frames.push({
        functionName: (webKit[1].trim() || '(anonymous)').slice(0, 80),
        fileName: sanitizeStackFileName(webKit[2]),
        lineNumber: Number.isNaN(lineNumber) ? undefined : lineNumber,
      });
    }
  }

  return frames;
}

export function buildSafeExceptionMessage(context: string, error: unknown): string {
  const errorName = error instanceof Error && error.name ? error.name : 'UnknownError';
  const safeCode = extractSafeErrorCode(error);
  return safeCode ? `${context}: ${errorName} (${safeCode})` : `${context}: ${errorName}`;
}

function inferCustomKeyType(value: string | number | boolean): ErrorCustomKey['type'] {
  if (typeof value === 'boolean') {
    return 'boolean';
  }
  if (typeof value === 'number') {
    return Number.isInteger(value) ? 'int' : 'double';
  }
  return 'string';
}

export async function recordNonFatalError(
  context: string,
  error: unknown,
  extraKeys?: Record<string, string | number | boolean>,
): Promise<void> {
  const safeMessage = buildSafeExceptionMessage(context, error);

  if (Capacitor.isNativePlatform() && nativeReporter) {
    try {
      const stacktrace = parseSanitizedStacktrace(error);
      const keysAndValues: ErrorCustomKey[] = [
        { key: 'error_context', value: context.slice(0, 80), type: 'string' },
      ];

      const safeCode = extractSafeErrorCode(error);
      if (safeCode) {
        keysAndValues.push({ key: 'error_code', value: safeCode, type: 'string' });
      }

      if (extraKeys) {
        for (const [key, value] of Object.entries(extraKeys)) {
          keysAndValues.push({
            key: key.slice(0, 64),
            value: typeof value === 'string' ? value.slice(0, 120) : value,
            type: inferCustomKeyType(value),
          });
        }
      }

      await nativeReporter.recordException({
        message: safeMessage,
        stacktrace: stacktrace.length > 0 ? stacktrace : undefined,
        keysAndValues,
      });
    } catch {
      // Telemetry failures must never disrupt the user experience.
    }
    return;
  }

  if (import.meta.env.DEV) {
    console.warn('[Habitus ErrorReporting noop]', safeMessage);
  }
}

export async function logCrashBreadcrumb(message: string): Promise<void> {
  const safeBreadcrumb = message.trim().slice(0, 120);
  if (!safeBreadcrumb) {
    return;
  }

  if (Capacitor.isNativePlatform() && nativeReporter) {
    try {
      await nativeReporter.log(safeBreadcrumb);
    } catch {
      // Telemetry failures must never disrupt the user experience.
    }
  }
}

export async function setCrashCustomKey(
  key: string,
  value: string | number | boolean,
): Promise<void> {
  if (Capacitor.isNativePlatform() && nativeReporter) {
    try {
      await nativeReporter.setCustomKey(
        key.slice(0, 64),
        typeof value === 'string' ? value.slice(0, 120) : value,
      );
    } catch {
      // Telemetry failures must never disrupt the user experience.
    }
  }
}
