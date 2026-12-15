import { virtual } from '@guidepup/virtual-screen-reader';
import { render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { Breadcrumb } from './Breadcrumb';

/**
 * Screen reader tests with Guidepup's Virtual Screen Reader. See Accordion.screenreader.test.tsx.
 */
describe('Breadcrumb screen reader', () => {
  afterEach(async () => {
    await virtual.stop();
  });

  const items = [{ label: 'Home', to: '/' }, { label: 'Profile', to: '/profile' }, { label: 'Jobs' }];
  const LinkComponent = ({ to, children }: { to: string; children: React.ReactNode }) => <a href={to}>{children}</a>;

  const renderBreadcrumb = () =>
    render(<Breadcrumb items={items} linkComponent={LinkComponent} ariaLabel="Breadcrumb" serviceVariant="yksilo" />);

  it('announces the navigation landmark, a list of links and the current page', async () => {
    const { container } = renderBreadcrumb();
    await virtual.start({ container });

    for (let i = 0; i < 14; i++) await virtual.next();
    // The "/" separators are aria-hidden and not read.
    expect(await virtual.spokenPhraseLog()).toEqual([
      'navigation, Breadcrumb',
      'list',
      'listitem, level 1, position 1, set size 3',
      'link, Home',
      'end of listitem, level 1, position 1, set size 3',
      'listitem, level 1, position 2, set size 3',
      'link, Profile',
      'end of listitem, level 1, position 2, set size 3',
      'listitem, level 1, position 3, set size 3',
      'current page',
      'Jobs',
      'end, current page',
      'end of listitem, level 1, position 3, set size 3',
      'end of list',
      'end of navigation, Breadcrumb',
    ]);
  });
});
