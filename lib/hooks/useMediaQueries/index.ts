import React from 'react';

const breakpoints = new Map<string, string>();

/** Read lazily because the stylesheet may arrive after the JS in dev, and the module must load in Node. */
const getBreakpoint = (name: string) => {
  if (typeof document === 'undefined') {
    return '';
  }
  let value = breakpoints.get(name);
  if (!value) {
    value = getComputedStyle(document.documentElement).getPropertyValue(`--ds-breakpoint-${name}`);
    if (value) {
      breakpoints.set(name, value);
    }
  }
  return value;
};

const useMediaQuery = (query: string) => {
  const subscribe = React.useCallback(
    (onChange: () => void) => {
      const mediaQuery = window.matchMedia(query);
      mediaQuery.addEventListener('change', onChange);
      return () => mediaQuery.removeEventListener('change', onChange);
    },
    [query],
  );

  return React.useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  );
};

export const useMediaQueries = () => ({
  sm: useMediaQuery(`(min-width: ${getBreakpoint('sm')})`),
  md: useMediaQuery(`(min-width: ${getBreakpoint('md')})`),
  lg: useMediaQuery(`(min-width: ${getBreakpoint('lg')})`),
  xl: useMediaQuery(`(min-width: ${getBreakpoint('xl')})`),
  reduceMotion: useMediaQuery('(prefers-reduced-motion: reduce)'),
});
