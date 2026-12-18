import { describe, expect, it, vi } from 'vitest';
import { prefersReducedMotion } from '@/utils/motion';

describe('prefersReducedMotion', () => {
  it('returns true when media query matches', () => {
    const matchMediaMock = vi.fn().mockReturnValue({ matches: true });
    vi.stubGlobal('matchMedia', matchMediaMock);

    expect(prefersReducedMotion()).toBe(true);

    vi.unstubAllGlobals();
  });

  it('returns false when media query does not match', () => {
    const matchMediaMock = vi.fn().mockReturnValue({ matches: false });
    vi.stubGlobal('matchMedia', matchMediaMock);

    expect(prefersReducedMotion()).toBe(false);

    vi.unstubAllGlobals();
  });
});
