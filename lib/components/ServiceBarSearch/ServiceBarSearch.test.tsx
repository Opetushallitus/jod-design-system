// oxlint-disable vitest/require-mock-type-parameters
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ServiceBarSearch, type ServiceBarSearchProps } from './ServiceBarSearch';

describe('ServiceBarSearch', () => {
  const baseProps: ServiceBarSearchProps = {
    expanded: false,
    onExpandedChange: vi.fn(),
    onSubmit: vi.fn(),
    placeholder: 'Search the service',
    ariaLabel: 'Search',
    searchLabel: 'Search',
    testId: 'searchbar',
  };

  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('matches snapshot', () => {
    const { container } = render(<ServiceBarSearch {...baseProps} />);
    expect(container.firstChild).toMatchSnapshot();
  });

  it('renders both the form and the toggle without relying on a media query', () => {
    render(<ServiceBarSearch {...baseProps} />);
    expect(screen.getByRole('searchbox', { name: 'Search' })).toBeInTheDocument();
    expect(screen.getByTestId('searchbar-toggle')).toBeInTheDocument();
  });

  it('expands from the toggle button', () => {
    const onExpandedChange = vi.fn();
    render(<ServiceBarSearch {...baseProps} onExpandedChange={onExpandedChange} />);
    fireEvent.click(screen.getByTestId('searchbar-toggle'));
    expect(onExpandedChange).toHaveBeenCalledWith(true);
  });

  it('focuses the input when expanded', () => {
    render(<ServiceBarSearch {...baseProps} expanded />);
    expect(screen.getByRole('searchbox')).toHaveFocus();
  });

  it('calls onSubmit with the value and resets after a delay', () => {
    const onSubmit = vi.fn();
    const onExpandedChange = vi.fn();
    render(<ServiceBarSearch {...baseProps} onSubmit={onSubmit} onExpandedChange={onExpandedChange} />);
    const input = screen.getByRole('searchbox');
    fireEvent.change(input, { target: { value: 'test' } });
    fireEvent.submit(screen.getByTestId('searchbar-form'));
    fireEvent.submit(screen.getByTestId('searchbar-form'));

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledWith('test');

    act(() => {
      vi.runAllTimers();
    });
    expect(input).toHaveValue('');
    expect(onExpandedChange).toHaveBeenCalledWith(false);
  });
});
