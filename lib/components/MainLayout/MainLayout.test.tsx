import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { MainLayout } from './MainLayout';

describe('MainLayout', () => {
  it('renders the component with correct title', () => {
    const { container } = render(
      <MainLayout breadcrumbComponent={null}>
        <div>Test content</div>
      </MainLayout>,
    );
    const component = screen.getByRole('main');
    expect(component).toBeInTheDocument();
    expect(container.firstChild).toMatchSnapshot();
  });

  it('renders the sidebar navigation when no media query matches', () => {
    render(
      <MainLayout breadcrumbComponent={null} navChildren={<a href="/">Side link</a>} testId="layout">
        <div>Test content</div>
      </MainLayout>,
    );
    expect(screen.getByTestId('layout-sidebar-nav')).toContainElement(screen.getByText('Side link'));
  });
});
