import { describe, expect, it } from 'vitest';
import { classifyGoogleSignInError } from '@/services/googleAuthErrors';

describe('classifyGoogleSignInError', () => {
  it('classifies user cancellations', () => {
    expect(classifyGoogleSignInError(new Error('SIGN_IN_CANCELLED 12501'))).toBe('cancelled');
    expect(classifyGoogleSignInError({ code: 'popup_closed_by_user' })).toBe('cancelled');
  });

  it('classifies Android Credential Manager OEM failures', () => {
    expect(classifyGoogleSignInError(new Error('GetCredentialException: No credentials available'))).toBe(
      'credential_manager_unavailable',
    );
  });

  it('classifies network failures', () => {
    expect(classifyGoogleSignInError({ code: 'ERR_NETWORK' })).toBe('network');
  });

  it('returns unknown for unrecognized errors', () => {
    expect(classifyGoogleSignInError(new Error('unexpected failure'))).toBe('unknown');
    expect(classifyGoogleSignInError(null)).toBe('unknown');
  });
});
