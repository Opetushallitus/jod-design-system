import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import React from 'react';
import { describe, expect, it } from 'vitest';

import { NavigationBar, NavigationBarLinkProps } from './NavigationBar';
import { TemporaryNoteStackElement } from './NoteStackContext';
import { NoteStackProvider } from './NoteStackProvider';
import { useNoteStack } from './useNoteStack';

/** Adds a collapsed temporary note to the note stack, which shows the "show all notes" button. */
const CollapsedTemporaryNote = ({ variant }: { variant: TemporaryNoteStackElement['variant'] }) => {
  const { addTemporaryNote } = useNoteStack();
  React.useEffect(() => {
    addTemporaryNote(() => ({ title: 'Huoltokatko', description: 'Palvelu on tauolla.', variant, isCollapsed: true }));
  }, [addTemporaryNote, variant]);
  return null;
};

describe('NavigationBar', () => {
  const user = {
    name: 'Reetta Räppänä',
    component: ({ children, ...rootProps }: NavigationBarLinkProps) => (
      <a href="/profile" aria-label="Profile" {...rootProps}>
        {children}
      </a>
    ),
  };

  it('renders no navigation items and no user', () => {
    const { container } = render(
      <NoteStackProvider>
        <NavigationBar
          renderLink={({ children }) => <div>{children}</div>}
          logo={{ to: '/', language: 'fi', srText: 'jod' }}
          serviceBarVariant="yksilo"
          serviceBarTitle="Osaamispolkuni"
          translations={{
            showAllNotesLabel: 'Näytä kaikki',
            ariaLabelCloseNote: 'Sulje ilmoitus',
          }}
          testId="nav"
        />
      </NoteStackProvider>,
    );

    // Assert snapshot
    expect(container.firstChild).toMatchSnapshot();
    expect(screen.getByTestId('nav')).toBeInTheDocument();

    // Assert user is not rendered
    const userAvatar = screen.queryByTitle(user.name);
    expect(userAvatar).toBeNull();
  });

  it('renders with serviceBar', () => {
    const contentText = 'Service Bar Content';
    render(
      <NoteStackProvider>
        <NavigationBar
          renderLink={({ children }) => <div>{children}</div>}
          logo={{ to: '/', language: 'fi', srText: 'jod' }}
          serviceBarVariant="yksilo"
          serviceBarTitle="Osaamispolkuni"
          serviceBarContent={<div>{contentText}</div>}
          translations={{
            showAllNotesLabel: 'Näytä kaikki',
            ariaLabelCloseNote: 'Sulje ilmoitus',
          }}
          testId="test"
        />
      </NoteStackProvider>,
    );

    const title = screen.getByText('Osaamispolkuni');
    expect(title).toBeInTheDocument();
    expect(title).toBeVisible();
    const serviceBar = screen.getByTestId('test-service-bar-and-notes-wrapper');
    expect(serviceBar).toBeInTheDocument();

    const content = screen.getByText(contentText);
    expect(content).toBeInTheDocument();
    expect(content).toBeVisible();
  });

  const renderNavigationBar = (children?: React.ReactNode) =>
    render(
      <NoteStackProvider>
        <NavigationBar
          renderLink={({ children }) => <div>{children}</div>}
          logo={{ to: '/', language: 'fi', srText: 'jod' }}
          serviceBarVariant="yksilo"
          serviceBarTitle="Osaamispolkuni"
          translations={{
            showAllNotesLabel: 'Näytä kaikki',
            ariaLabelCloseNote: 'Sulje ilmoitus',
          }}
          testId="nav"
        />
        {children}
      </NoteStackProvider>,
    );

  it('applies the note colors and the font size to the show all notes button', async () => {
    renderNavigationBar(<CollapsedTemporaryNote variant="error" />);

    expect(await screen.findByRole('button', { name: /Näytä kaikki/ })).toHaveClass(
      'ds:bg-alert-1',
      'ds:text-white',
      'ds:text-button-sm',
    );
  });

  it('animates the service bar and notes with a 300 ms transition', () => {
    renderNavigationBar();

    expect(screen.getByTestId('nav-service-bar').parentElement).toHaveClass('ds:transition-[top]', 'ds:duration-300');
  });
});
