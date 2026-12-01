// oxlint-disable vitest/require-mock-type-parameters
import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';

import { LazyTooltip } from './LazyTooltip';

describe('LazyTooltip', () => {
  it('keeps the trigger’s own event handlers and ref, before and after the tooltip is set up', async () => {
    const user = userEvent.setup();
    const ref = React.createRef<HTMLButtonElement>();
    const handlers = {
      onClick: vi.fn(),
      onFocus: vi.fn(),
      onBlur: vi.fn(),
      onKeyDown: vi.fn(),
      onMouseEnter: vi.fn(),
      onMouseLeave: vi.fn(),
    };
    render(
      <>
        <LazyTooltip content="Tip">
          <button ref={ref} {...handlers}>
            Trigger
          </button>
        </LazyTooltip>
        <button>After</button>
      </>,
    );
    const trigger = screen.getByRole('button', { name: 'Trigger' });
    expect(ref.current).toBe(trigger);

    // Focus sets the tooltip up; the key press and the click then reach the set-up trigger.
    await user.tab();
    expect(screen.getByRole('tooltip', { hidden: true })).toHaveTextContent('Tip');
    await user.keyboard('a');
    await user.click(trigger);
    await user.unhover(trigger);
    await user.tab();

    expect(handlers.onFocus).toHaveBeenCalledTimes(1);
    // 'a', then the Tab that moves focus away
    expect(handlers.onKeyDown.mock.calls.map(([event]) => (event as React.KeyboardEvent).key)).toEqual(['a', 'Tab']);
    expect(handlers.onClick).toHaveBeenCalledTimes(1);
    expect(handlers.onMouseEnter).toHaveBeenCalledTimes(1);
    expect(handlers.onMouseLeave).toHaveBeenCalledTimes(1);
    expect(handlers.onBlur).toHaveBeenCalledTimes(1);
    expect(ref.current).toBe(trigger);
  });

  it('renders the trigger unchanged without content', async () => {
    const user = userEvent.setup();
    render(
      <LazyTooltip content={null}>
        <button>Trigger</button>
      </LazyTooltip>,
    );

    await user.tab();

    expect(screen.getByRole('button', { name: 'Trigger' })).toHaveFocus();
    expect(screen.queryByRole('tooltip', { hidden: true })).not.toBeInTheDocument();
  });
});
