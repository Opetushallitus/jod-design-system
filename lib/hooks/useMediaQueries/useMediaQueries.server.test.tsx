// @vitest-environment node
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { useMediaQueries } from '.';

const Probe = () => <>{Object.values(useMediaQueries()).join(',')}</>;

describe('useMediaQueries on the server', () => {
  it('renders without window or document and returns false for every query', () => {
    expect(renderToString(<Probe />)).toBe('false,false,false,false,false');
  });
});
