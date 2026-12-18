// oxlint-disable vitest/require-mock-type-parameters
import { act, render, screen } from '@testing-library/react';
import { DayTableCellState } from '@zag-js/date-picker';
import React from 'react';
import { userEvent } from 'storybook/test';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { Datepicker } from './Datepicker';
import { getDatepickerTranslations } from './DatepickerTranslations';

vi.mock('./DatePickerFocusTrap', () => ({
  DatepickerFocusTrap: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

describe('Datepicker', () => {
  const label = 'Pick a date dude!';
  const placeholder = 'pp.kk.vvvv';
  const value = '2024-05-01';
  const formattedValue = '1.5.2024';
  const onChange = vi.fn();

  const viewTranslations = {
    day: {
      next: 'Switch to next month',
      view: 'Switch to month view',
      prev: 'Switch to previous month',
    },
    month: {
      next: 'Switch to next year',
      view: 'Switch to year view',
      prev: 'Switch to previous year',
    },
    year: {
      next: 'Switch to next decade',
      view: 'Switch to day view',
      prev: 'Switch to previous decade',
    },
  };

  const dayCell = (state: DayTableCellState) => `Choose ${state.valueText}`;
  const trigger = (open: boolean) => (open ? 'Close calendar' : 'Open calendar');
  const roleDescriptions = {
    datepicker: 'Date picker',
    calendarMonth: 'Calendar month view',
    calendarYear: 'Calendar year view',
    calendarDecade: 'Calendar decade view',
  };

  afterEach(() => {
    onChange.mockClear();
  });

  const translations = getDatepickerTranslations(viewTranslations, dayCell, trigger, roleDescriptions);

  it('renders correctly', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2024, 6, 1, 12, 0, 0));
    vi.runAllTimers();

    const { container } = render(
      <Datepicker
        label={label}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        translations={translations}
      />,
    );
    expect(container.firstChild).toMatchSnapshot();
    vi.useRealTimers();
  });

  it('renders the correct label', () => {
    render(
      <Datepicker
        label={label}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        translations={translations}
        testId="dp"
      />,
    );
    expect(screen.getByText(label)).toBeInTheDocument();
    expect(screen.getByTestId('dp-field')).toBeInTheDocument();
    expect(screen.getByTestId('dp-label')).toBeInTheDocument();
    expect(screen.getByTestId('dp-input')).toBeInTheDocument();
    expect(screen.getByTestId('dp-trigger')).toBeInTheDocument();
  });

  it('renders the correct initial value', () => {
    render(
      <Datepicker
        label={label}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        translations={translations}
      />,
    );
    expect(screen.getByDisplayValue(formattedValue)).toBeInTheDocument();
  });

  it('calls onValueChange when a new date is typed into the input', async () => {
    render(
      <Datepicker
        name="startDate"
        label={label}
        placeholder={placeholder}
        onChange={onChange}
        translations={translations}
      />,
    );
    const input = screen.getByRole('textbox');
    const user = userEvent.setup();
    await act(async () => {
      await user.type(input, '01.06.2024');
      await user.tab();
    });
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        target: { name: 'startDate', value: '2024-06-01' },
      }),
    );
  });

  it('can clear the value', async () => {
    const value = {
      date: '2020-01-01',
    };
    const onChangeMock = vi.fn().mockImplementation((event: React.ChangeEvent<HTMLInputElement>) => {
      value.date = event.target.value;
    });
    render(
      <Datepicker
        name="startDate"
        label={label}
        placeholder={placeholder}
        onChange={onChangeMock}
        value={value.date}
        translations={translations}
      />,
    );
    const input = screen.getByRole('textbox');
    const user = userEvent.setup();
    await act(async () => {
      await user.clear(input);
      await user.tab();
    });

    expect(onChangeMock).toHaveBeenCalledWith(
      expect.objectContaining({
        target: { name: 'startDate', value: '' },
      }),
    );

    expect(value.date).toBe('');
  });

  it('does not prefix selected day when selected prefix is not provided', async () => {
    render(
      <Datepicker
        label={label}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        translations={translations}
      />,
    );

    const user = userEvent.setup();
    await act(async () => {
      await user.click(screen.getByRole('button', { name: 'Open calendar' }));
    });

    const selectedDayButton = document.querySelector('button[data-selected]');
    expect(selectedDayButton).toBeInTheDocument();
    expect(selectedDayButton).toHaveAccessibleName(/^Choose/);
    expect(selectedDayButton).not.toHaveAccessibleName(/Selected\./);
  });

  it('allows custom selected day prefix via options object', async () => {
    const prefixTranslations = getDatepickerTranslations(viewTranslations, dayCell, trigger, roleDescriptions, {
      selectedDayPrefix: 'Selected.',
    });

    render(
      <Datepicker
        label={label}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        translations={prefixTranslations}
      />,
    );

    const user = userEvent.setup();
    await act(async () => {
      await user.click(screen.getByRole('button', { name: 'Open calendar' }));
    });

    expect(screen.getByRole('button', { name: /Selected\. Choose/ })).toBeInTheDocument();
  });

  it('applies the font size and the text color to the calendar days', async () => {
    render(
      <Datepicker
        label={label}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        translations={translations}
      />,
    );

    const user = userEvent.setup();
    await act(async () => {
      await user.click(screen.getByRole('button', { name: 'Open calendar' }));
    });

    const selectedDayButton = document.querySelector('button[data-selected]');
    expect(selectedDayButton).toHaveClass('ds:text-body-md', 'ds:text-primary-gray');
  });

  it('is not marked invalid without an error message', () => {
    render(<Datepicker label={label} value={value} onChange={onChange} translations={translations} testId="dp" />);
    expect(screen.getByTestId('dp-input')).not.toHaveAttribute('aria-invalid', 'true');
    expect(screen.queryByTestId('dp-error')).not.toBeInTheDocument();
  });

  it('renders the error message and marks the input invalid', () => {
    render(
      <Datepicker
        label={label}
        value={value}
        onChange={onChange}
        translations={translations}
        testId="dp"
        help="Help text"
        errorMessage="Invalid date"
      />,
    );
    const input = screen.getByTestId('dp-input');
    const error = screen.getByTestId('dp-error');
    expect(error).toHaveTextContent('Invalid date');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input.getAttribute('aria-describedby')?.split(' ')).toEqual([screen.getByTestId('dp-help').id, error.id]);
  });
});
