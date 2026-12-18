/**
 * Validates internal navigation redirects to prevent open-redirect vulnerabilities.
 * Only relative in-app paths starting with a single "/" are accepted.
 */
export function resolveSafeRedirect(
  candidate: unknown,
  fallback = '/tabs/home',
): string {
  if (typeof candidate !== 'string') {
    return fallback;
  }

  const trimmed = candidate.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.startsWith('/\\')) {
    return fallback;
  }

  if (/^[a-zA-Z][a-zA-Z\d+.-]*:/.test(trimmed)) {
    return fallback;
  }

  return trimmed;
}
