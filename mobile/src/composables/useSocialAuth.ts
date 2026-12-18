import { SocialLogin } from '@capgo/capacitor-social-login';
import { classifyGoogleSignInError } from '@/services/googleAuthErrors';
import { logCrashBreadcrumb, recordNonFatalError } from '@/services/errorReportingService';

export async function initSocialLogin(): Promise<void> {
  const webClientId = import.meta.env.VITE_GOOGLE_WEB_CLIENT_ID;

  if (!webClientId) {
    console.warn('VITE_GOOGLE_WEB_CLIENT_ID não está definido nas variáveis de ambiente.');
    return;
  }

  await SocialLogin.initialize({
    google: {
      webClientId,
    },
  });
}

export async function loginWithGoogle(): Promise<string> {
  void logCrashBreadcrumb('auth:google_signin_start');

  try {
    const result = await SocialLogin.login({
      provider: 'google',
      options: {},
    });

    return (result.result as { idToken: string }).idToken;
  } catch (error) {
    const kind = classifyGoogleSignInError(error);
    void logCrashBreadcrumb(`auth:google_signin_error:${kind}`);

    if (kind !== 'cancelled') {
      void recordNonFatalError('auth:google_signin', error, { error_kind: kind });
    }

    throw error;
  }
}
