import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { cx } from './cva';

// Read from disk: Vitest replaces imported CSS with an empty string, `?raw` included.
const theme = readFileSync(join(import.meta.dirname, 'theme.css'), 'utf8');

/**
 * Names of the tokens that lib/theme.css defines in a namespace, e.g. `body-md` for
 * `--text-body-md`. Sub-properties such as `--text-body-md--line-height` are skipped.
 */
const themeTokens = (namespace: string) => [
  ...new Set(
    [...theme.matchAll(new RegExp(String.raw`^\s*--${namespace}-([a-z0-9-]+?)(?:--[a-z-]+)?:`, 'gm'))].map(
      ([, name]) => name,
    ),
  ),
];

const textTokens = themeTokens('text');
const shadowTokens = themeTokens('shadow');
const containerTokens = themeTokens('container');

describe('cx', () => {
  it('finds the theme tokens', () => {
    expect(textTokens).toContain('body-md');
    expect(shadowTokens).toEqual(['border']);
    expect(containerTokens).toContain('input-short');
  });

  // tailwind-merge's default config knows only the default Tailwind theme: it would treat the
  // theme's font sizes as text colors and its shadow and container tokens as something else.
  // These tests read the tokens from lib/theme.css, so they fail when cva.ts misses a token.
  describe('theme tokens', () => {
    it.each(textTokens)('keeps the font size ds:text-%s next to a text color', (token) => {
      expect(cx(`ds:text-${token}`, 'ds:text-white')).toBe(`ds:text-${token} ds:text-white`);
      expect(cx('ds:text-white', `ds:text-${token}`)).toBe(`ds:text-white ds:text-${token}`);
    });

    it('keeps a font size next to a text color without the ds: prefix', () => {
      expect(cx('text-body-md', 'text-secondary-gray')).toBe('text-body-md text-secondary-gray');
    });

    it.each(shadowTokens)('treats ds:shadow-%s as a box shadow', (token) => {
      expect(cx(`ds:shadow-${token}`, 'ds:shadow-none')).toBe('ds:shadow-none');
    });

    it.each(containerTokens)('treats ds:max-w-%s as a max width', (token) => {
      expect(cx(`ds:max-w-${token}`, 'ds:max-w-full')).toBe('ds:max-w-full');
    });
  });

  describe('merging', () => {
    it('keeps the later of two text colors', () => {
      expect(cx('ds:text-primary-gray', 'ds:text-white')).toBe('ds:text-white');
    });

    it('keeps the later of two font sizes', () => {
      expect(cx('ds:text-body-md', 'ds:text-heading-2')).toBe('ds:text-heading-2');
    });

    it('keeps classes that have different variants', () => {
      expect(cx('ds:text-primary-gray', 'ds:hover:text-white', 'ds:sm:text-white')).toBe(
        'ds:text-primary-gray ds:hover:text-white ds:sm:text-white',
      );
    });

    // The consuming apps use cx with their own unprefixed Tailwind classes.
    it('merges unprefixed classes', () => {
      expect(cx('text-primary-gray', 'text-white')).toBe('text-white');
    });

    it('does not merge a ds: class with an unprefixed class', () => {
      expect(cx('ds:text-primary-gray', 'text-white')).toBe('ds:text-primary-gray text-white');
    });
  });
});
