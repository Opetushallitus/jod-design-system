// oxlint-disable vitest/require-mock-type-parameters
import { act, fireEvent, render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Tag } from './Tag';

describe('Tag', () => {
  it('matches the snapshot', () => {
    const { container } = render(<Tag label="Label here" onClick={vi.fn()} />);
    expect(container).toMatchSnapshot();
  });

  it('renders the label correctly', () => {
    const label = 'Test Label';
    const { getByText } = render(<Tag label={label} onClick={vi.fn()} testId="tag1" />);
    expect(document.querySelector('[data-testid="tag1"]')).toBeInTheDocument();
    expect(getByText(label)).toBeInTheDocument();
  });

  it('calls the onClick function when clicked', () => {
    const onClick = vi.fn();
    const { getByRole } = render(<Tag label="onClick testing" onClick={onClick} testId="tag2" />);
    fireEvent.click(getByRole('button'));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('should have cursor-pointer class when variant is not presentation', () => {
    const { container } = render(<Tag label="selectable" variant="selectable" onClick={vi.fn()} />);
    const tagElement = container.firstChild;
    expect(tagElement).toHaveClass('ds:cursor-pointer');
  });

  it('should not have cursor-pointer class when variant is presentation', () => {
    const { container } = render(<Tag label="presentation" variant="presentation" />);
    const tagElement = container.firstChild;
    expect(tagElement).not.toHaveClass('ds:cursor-pointer');
  });

  it('should have cursor-pointer class by default (when variant not specified)', () => {
    const { container } = render(<Tag label="default" onClick={vi.fn()} />);
    const tagElement = container.firstChild;
    expect(tagElement).toHaveClass('ds:cursor-pointer');
  });

  it.each([
    ['tyopaikka', 'added', 'ds:ring-primary-4-light-1', 'ds:bg-primary-4-light-1'],
    ['koulutus', 'added', 'ds:ring-primary-2-light-1', 'ds:bg-primary-2-light-1'],
    ['vapaa-ajan-teema', 'added', 'ds:ring-primary-1-light-1', 'ds:bg-primary-1-light-1'],
    ['jotain-muuta', 'added', 'ds:ring-primary-5-light-2', 'ds:bg-primary-5-light-2'],
    ['kiinnostus', 'added', 'ds:ring-primary-3-light-1', 'ds:bg-primary-3-light-1'],
    ['tyopaikka', 'selectable', 'ds:ring-primary-4-light-2', 'ds:bg-primary-4-light-2'],
    ['koulutus', 'selectable', 'ds:ring-primary-2-light-2', 'ds:bg-primary-2-light-2'],
    ['vapaa-ajan-teema', 'selectable', 'ds:ring-primary-1-light-2', 'ds:bg-primary-1-light-2'],
    ['jotain-muuta', 'selectable', 'ds:ring-bg-gray-2', 'ds:bg-bg-gray-2'],
    ['kiinnostus', 'selectable', 'ds:ring-primary-3-light-2', 'ds:bg-primary-3-light-2'],
  ] as const)(
    'renders a hollow %s %s tag with the corresponding ring color',
    (sourceType, variant, ringClass, backgroundClass) => {
      const { getByRole } = render(
        <Tag label="hollow" sourceType={sourceType} variant={variant} hollow onClick={vi.fn()} />,
      );

      expect(getByRole('button')).toHaveClass(
        'ds:bg-white',
        'ds:ring-2',
        'ds:ring-inset',
        'ds:px-4',
        'ds:py-2',
        ringClass,
      );
      expect(getByRole('button')).not.toHaveClass(backgroundClass);
    },
  );
});

describe('Tag tooltip', () => {
  const TOOLTIP = 'This is the tooltip text';
  let user: ReturnType<typeof userEvent.setup>;

  beforeEach(() => {
    // shouldAdvanceTime: Testing Library waits on a real setTimeout(0) after each user event.
    vi.useFakeTimers({ shouldAdvanceTime: true });
    user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  const advance = async (ms: number) => {
    await act(async () => {
      vi.advanceTimersByTime(ms);
    });
  };
  // The tooltip is aria-hidden: the tag carries its text for screen readers.
  const queryTooltip = () => screen.queryByRole('tooltip', { hidden: true });
  const getTag = (label: string) => screen.getByRole('button', { name: new RegExp(`^${label}`) });

  // Floating UI registers a blur listener on window for every tooltip it sets up.
  const trackWindowBlurListeners = () => {
    const add = vi.spyOn(window, 'addEventListener');
    const remove = vi.spyOn(window, 'removeEventListener');
    const count = (spy: typeof add | typeof remove) => spy.mock.calls.filter(([type]) => type === 'blur').length;
    return () => count(add) - count(remove);
  };

  it('sets up the tooltip only while a tag is hovered', async () => {
    const setUpTooltips = trackWindowBlurListeners();
    render(
      <>
        <Tag label="First" tooltip={TOOLTIP} onClick={vi.fn()} />
        <Tag label="Second" tooltip={TOOLTIP} onClick={vi.fn()} />
      </>,
    );
    expect(setUpTooltips()).toBe(0);

    await user.hover(getTag('First'));
    expect(setUpTooltips()).toBe(1);

    await user.unhover(getTag('First'));
    expect(setUpTooltips()).toBe(0);
  });

  it('opens on hover after the delay, keeping the same tag element, and closes when the pointer leaves', async () => {
    const setUpTooltips = trackWindowBlurListeners();
    render(<Tag label="Label" tooltip={TOOLTIP} onClick={vi.fn()} />);
    const tag = getTag('Label');

    await user.hover(tag);
    await advance(400);
    expect(queryTooltip()).not.toBeInTheDocument();
    await advance(100);
    expect(queryTooltip()).toHaveTextContent(TOOLTIP);
    expect(getTag('Label')).toBe(tag);

    await user.unhover(tag);
    await advance(150);
    expect(queryTooltip()).not.toBeInTheDocument();
    expect(setUpTooltips()).toBe(0);
  });

  it('does not open when the pointer leaves before the delay', async () => {
    render(<Tag label="Label" tooltip={TOOLTIP} onClick={vi.fn()} />);

    await user.hover(getTag('Label'));
    await advance(300);
    await user.unhover(getTag('Label'));
    await advance(500);

    expect(queryTooltip()).not.toBeInTheDocument();
  });

  it('opens on keyboard focus, closes with Escape keeping focus on the tag, and reopens on the next focus', async () => {
    render(
      <>
        <button>Before</button>
        <Tag label="Label" tooltip={TOOLTIP} onClick={vi.fn()} />
        <button>After</button>
      </>,
    );

    await user.tab();
    await user.tab();
    expect(getTag('Label')).toHaveFocus();
    expect(queryTooltip()).toHaveTextContent(TOOLTIP);

    await user.keyboard('{Escape}');
    expect(queryTooltip()).not.toBeInTheDocument();
    expect(getTag('Label')).toHaveFocus();

    await user.tab({ shift: true });
    await advance(0);
    expect(screen.getByRole('button', { name: 'Before' })).toHaveFocus();
    await user.tab();
    expect(getTag('Label')).toHaveFocus();
    expect(queryTooltip()).toHaveTextContent(TOOLTIP);
  });

  it('closes when focus moves to the next element and tears the tooltip down', async () => {
    const setUpTooltips = trackWindowBlurListeners();
    render(
      <>
        <Tag label="Label" tooltip={TOOLTIP} onClick={vi.fn()} />
        <button>After</button>
      </>,
    );

    await user.tab();
    expect(queryTooltip()).toBeInTheDocument();

    await user.tab();
    await advance(0);
    expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
    expect(queryTooltip()).not.toBeInTheDocument();
    expect(setUpTooltips()).toBe(0);
  });

  it('calls onClick and keeps an open tooltip open when clicked', async () => {
    const onClick = vi.fn();
    render(<Tag label="Label" tooltip={TOOLTIP} onClick={onClick} />);

    await user.hover(getTag('Label'));
    await advance(500);
    expect(queryTooltip()).toBeInTheDocument();

    await user.click(getTag('Label'));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(queryTooltip()).toBeInTheDocument();
  });

  it('opens on a tap and stays open until a tap elsewhere, also when the browser ends the hover after the tap', async () => {
    const onClick = vi.fn();
    render(
      <>
        <Tag label="Label" tooltip={TOOLTIP} onClick={onClick} />
        <button>Elsewhere</button>
      </>,
    );

    await user.pointer({ keys: '[TouchA]', target: getTag('Label') });
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(queryTooltip()).toHaveTextContent(TOOLTIP);

    // Chromium on Linux sends these right after the click of a tap; on phones the hover stays until a tap elsewhere.
    fireEvent.mouseOut(getTag('Label'));
    fireEvent.mouseLeave(getTag('Label'));
    await advance(150);
    expect(queryTooltip()).toHaveTextContent(TOOLTIP);

    await user.pointer({ keys: '[TouchA]', target: screen.getByRole('button', { name: 'Elsewhere' }) });
    await advance(150);
    expect(queryTooltip()).not.toBeInTheDocument();
  });

  it('does not open on a mouse click, which only performs the tag action', async () => {
    const onClick = vi.fn();
    render(<Tag label="Label" tooltip={TOOLTIP} onClick={onClick} />);

    // A click without hovering first, as after the tooltip was closed with Escape
    fireEvent.pointerDown(getTag('Label'), { pointerType: 'mouse' });
    fireEvent.click(getTag('Label'));
    await advance(0);

    expect(onClick).toHaveBeenCalledTimes(1);
    expect(queryTooltip()).not.toBeInTheDocument();
  });

  it('does not describe the tag with the tooltip, which repeats text the tag already has', async () => {
    render(<Tag label="Label" tooltip={TOOLTIP} onClick={vi.fn()} />);

    await user.tab();
    const tooltip = queryTooltip();
    expect(tooltip).toHaveAttribute('aria-hidden', 'true');
    expect(getTag('Label')).toHaveAccessibleName(new RegExp(`^Label.*${TOOLTIP}$`));
    expect(getTag('Label')).not.toHaveAttribute('aria-describedby');
    expect(getTag('Label')).not.toHaveAttribute('aria-expanded');
  });

  it('sets up nothing without a tooltip', async () => {
    const setUpTooltips = trackWindowBlurListeners();
    render(<Tag label="Label" onClick={vi.fn()} />);

    await user.hover(getTag('Label'));
    await advance(500);
    await user.tab();

    expect(queryTooltip()).not.toBeInTheDocument();
    expect(setUpTooltips()).toBe(0);
  });

  it('keeps focus on the tag when a tooltip is added to it', async () => {
    const { rerender } = render(<Tag label="Label" onClick={vi.fn()} />);
    await user.tab();
    const tag = getTag('Label');

    rerender(<Tag label="Label" tooltip={TOOLTIP} onClick={vi.fn()} />);

    expect(getTag('Label')).toBe(tag);
    expect(tag).toHaveFocus();
  });
});
