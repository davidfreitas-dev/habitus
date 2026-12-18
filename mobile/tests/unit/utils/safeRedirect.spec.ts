import { describe, expect, it } from 'vitest';
import { resolveSafeRedirect } from '@/utils/safeRedirect';

describe('resolveSafeRedirect', () => {
  it('accepts valid internal relative paths', () => {
    expect(resolveSafeRedirect('/tabs/home')).toBe('/tabs/home');
    expect(resolveSafeRedirect('/tabs/statistics?period=M')).toBe('/tabs/statistics?period=M');
  });

  it('rejects protocol-relative, external URLs and non-strings', () => {
    expect(resolveSafeRedirect('//evil.com')).toBe('/tabs/home');
    expect(resolveSafeRedirect('/\\evil.com')).toBe('/tabs/home');
    expect(resolveSafeRedirect('https://evil.com')).toBe('/tabs/home');
    expect(resolveSafeRedirect('javascript:alert(1)')).toBe('/tabs/home');
    expect(resolveSafeRedirect(undefined, '/signin')).toBe('/signin');
  });
});
