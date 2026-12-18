import { type ClassValue, cx as cvaCx } from 'cva';
import { defineConfig } from 'cva/config';
import { extendTailwindMerge } from 'tailwind-merge';

/**
 * tailwind-merge only knows the default Tailwind theme, so it misclassifies the tokens that
 * lib/theme.css adds: it would treat `text-body-md` as a text color and drop it next to
 * `text-white`. These lists must name every `--text-*`, `--shadow-*` and `--container-*` token
 * in lib/theme.css; lib/cva.test.ts fails when one is missing.
 *
 * Do not set `prefix: 'ds'`: tailwind-merge would then leave unprefixed classes unmerged, and
 * the consuming apps use `cx` with their own unprefixed classes. Without it, `ds:` is handled
 * like a variant, so `ds:` classes and unprefixed classes are each merged among themselves.
 */
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: [
        'hero',
        'hero-mobile',
        'heading-1',
        'heading-1-mobile',
        'heading-2',
        'heading-2-mobile',
        'heading-3',
        'heading-3-mobile',
        'heading-4',
        'heading-4-mobile',
        'heading-5',
        'heading-5-mobile',
        'body-lg',
        'body-lg-mobile',
        'body-md',
        'body-md-mobile',
        'body-sm',
        'body-sm-mobile',
        'body-xs',
        'body-xs-mobile',
        'form-label',
        'form-error',
        'help',
        'button-lg',
        'button-md',
        'button-sm',
        'attrib-title',
        'attrib-value',
        'menu',
        'card-label',
        'card-label-lg',
        'card-heading',
        'card-heading-mobile',
      ],
      shadow: ['border'],
      container: ['modal-content', 'input-short', 'input-medium', 'input-long'],
    },
  },
});

export const { cva, cx } = defineConfig({
  cx: (...inputs: ClassValue[]) => twMerge(cvaCx(...inputs)),
});
