import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useMediaQueries } from '.';

describe('useMediaQueries', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns the matchMedia result and updates on change', () => {
    let matches = false;
    const listeners = new Set<() => void>();
    vi.spyOn(window, 'matchMedia').mockImplementation(
      (query) =>
        ({
          get matches() {
            return query === '(prefers-reduced-motion: reduce)' && matches;
          },
          addEventListener: (_: string, listener: () => void) => listeners.add(listener),
          removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
        }) as unknown as MediaQueryList,
    );

    const { result } = renderHook(() => useMediaQueries());
    expect(result.current.reduceMotion).toBe(false);

    matches = true;
    act(() => listeners.forEach((listener) => listener()));
    expect(result.current.reduceMotion).toBe(true);
    expect(result.current.sm).toBe(false);
  });
});
