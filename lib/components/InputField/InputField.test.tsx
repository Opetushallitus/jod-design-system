// oxlint-disable vitest/require-mock-type-parameters
import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { InputField } from './InputField';

describe('InputField', () => {
  const label = 'Username';

  it('renders label correctly', () => {
    const value = 'john';
    const onChange = vi.fn();
    const { container } = render(<InputField value={value} onChange={onChange} label={label} testId="input" />);
    expect(screen.getByTestId('input-field')).toBeInTheDocument();
    expect(screen.getByTestId('input-label')).toBeInTheDocument();
    expect(screen.getByTestId('input-input')).toBeInTheDocument();
    const labelElement = screen.getByText(label);
    expect(labelElement).toBeInTheDocument();
    expect(container).toMatchSnapshot();
  });

  it('renders input correctly', () => {
    const placeholder = 'Enter your username';
    const value = 'john';
    const onChange = vi.fn();
    const { container } = render(
      <InputField value={value} onChange={onChange} label={label} placeholder={placeholder} testId="input2" />,
    );
    expect(screen.getByTestId('input2-field')).toBeInTheDocument();
    expect(screen.getByTestId('input2-label')).toBeInTheDocument();
    expect(screen.getByTestId('input2-input')).toBeInTheDocument();
    const inputElement = screen.getByPlaceholderText(placeholder);
    expect(inputElement).toBeInTheDocument();
    expect(container).toMatchSnapshot();
  });

  it('renders help text correctly', () => {
    const helpText = 'Please enter your username';
    const value = 'john';
    const onChange = vi.fn();
    const { container } = render(
      <InputField value={value} onChange={onChange} label={label} help={helpText} testId="input3" />,
    );
    expect(screen.getByTestId('input3-field')).toBeInTheDocument();
    expect(screen.getByTestId('input3-label')).toBeInTheDocument();
    expect(screen.getByTestId('input3-input')).toBeInTheDocument();
    expect(screen.getByTestId('input3-help')).toBeInTheDocument();
    const helpElement = screen.getByText(helpText);
    expect(helpElement).toBeInTheDocument();
    expect(container).toMatchSnapshot();
  });

  it('updates input value correctly', () => {
    const onChange = vi.fn();
    const value = 'test value';
    const { container } = render(<InputField value={value} onChange={onChange} label={label} testId="input4" />);
    expect(screen.getByTestId('input4-field')).toBeInTheDocument();
    expect(screen.getByTestId('input4-label')).toBeInTheDocument();
    expect(screen.getByTestId('input4-input')).toBeInTheDocument();
    const inputElement = screen.getByRole('textbox');
    fireEvent.change(inputElement, { target: { value: 'new value' } });
    expect(onChange).toHaveBeenCalled();
    expect(container).toMatchSnapshot();
  });

  it('uses text type and disables autocomplete by default', () => {
    render(<InputField onChange={vi.fn()} label={label} testId="input5" />);
    const inputElement = screen.getByTestId('input5-input');
    expect(inputElement).toHaveAttribute('type', 'text');
    expect(inputElement).toHaveAttribute('autocomplete', 'off');
  });

  it('sets type and autocomplete attributes', () => {
    render(<InputField onChange={vi.fn()} label={label} type="email" autoComplete="email" testId="input6" />);
    const inputElement = screen.getByTestId('input6-input');
    expect(inputElement).toHaveAttribute('type', 'email');
    expect(inputElement).toHaveAttribute('autocomplete', 'email');
  });

  it('applies the text color and the font size to the input', () => {
    render(<InputField value="john" onChange={vi.fn()} label={label} />);

    expect(screen.getByRole('textbox', { name: label })).toHaveClass('ds:text-primary-gray', 'ds:text-body-md');
  });
});
