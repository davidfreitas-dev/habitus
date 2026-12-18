export type GoogleSignInErrorKind =
  | 'cancelled'
  | 'credential_manager_unavailable'
  | 'network'
  | 'unknown';

const CANCELLED_PATTERNS = [
  'cancel',
  'canceled',
  'cancelled',
  '12501', // SIGN_IN_CANCELLED
  'popup_closed_by_user',
  'user_cancelled',
];

const CREDENTIAL_MANAGER_PATTERNS = [
  'credential manager',
  'no credentials available',
  'getcredentialexception',
  '16:', // Play Services / MIUI Credential Manager OEM failure
  'cannot find a matching credential',
];

const NETWORK_PATTERNS = [
  'network',
  'err_network',
  '7:', // NETWORK_ERROR
  'offline',
  'timeout',
];

function extractErrorText(error: unknown): string {
  if (typeof error === 'string') {
    return error.toLowerCase();
  }
  if (error && typeof error === 'object') {
    const parts: string[] = [];
    if ('code' in error && typeof (error as { code?: unknown }).code === 'string') {
      parts.push((error as { code: string }).code);
    }
    if ('message' in error && typeof (error as { message?: unknown }).message === 'string') {
      parts.push((error as { message: string }).message);
    }
    return parts.join(' ').toLowerCase();
  }
  return '';
}

export function classifyGoogleSignInError(error: unknown): GoogleSignInErrorKind {
  const text = extractErrorText(error);
  if (!text) {
    return 'unknown';
  }

  if (CANCELLED_PATTERNS.some((pattern) => text.includes(pattern))) {
    return 'cancelled';
  }

  if (CREDENTIAL_MANAGER_PATTERNS.some((pattern) => text.includes(pattern))) {
    return 'credential_manager_unavailable';
  }

  if (NETWORK_PATTERNS.some((pattern) => text.includes(pattern))) {
    return 'network';
  }

  return 'unknown';
}
