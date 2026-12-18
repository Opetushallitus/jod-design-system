// oxlint-disable vitest/require-mock-type-parameters
import { act, render, screen, waitFor } from '@testing-library/react';
import React from 'react';
import { userEvent } from 'storybook/test';
import { describe, expect, it, vi } from 'vitest';

import { ConfirmDialog } from './ConfirmDialog';

describe('ConfirmDialog', () => {
  it('renders dialog when showDialog is called', async () => {
    const user = userEvent.setup();
    render(
      <ConfirmDialog
        title="ConfirmDialog rendered"
        description="Are you sure?"
        onConfirm={vi.fn()}
        confirmText="Confirm"
        cancelText="Cancel"
      >
        {(showDialog) => (
          <button onClick={showDialog} className="ds:cursor-pointer">
            Show for rendering
          </button>
        )}
      </ConfirmDialog>,
    );

    await act(async () => {
      await user.click(screen.getByText('Show for rendering'));
    });

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('ConfirmDialog rendered')).toBeInTheDocument();
    expect(screen.getByText('Are you sure?')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Confirm' })).toBeInTheDocument();
  });

  it('calls onConfirm when confirm button is clicked', async () => {
    const onConfirmMock = vi.fn();
    const user = userEvent.setup();
    render(
      <ConfirmDialog
        title="onConfirm called"
        description="Are you sure?"
        onConfirm={onConfirmMock}
        confirmText="Confirm"
        cancelText="Cancel"
      >
        {(showDialog) => (
          <button onClick={showDialog} className="ds:cursor-pointer">
            Show for onConfirm
          </button>
        )}
      </ConfirmDialog>,
    );
    await act(async () => {
      await user.click(screen.getByText('Show for onConfirm'));
    });
    await act(async () => {
      await user.click(screen.getByText('Confirm'));
    });

    expect(onConfirmMock).toHaveBeenCalled();
  });

  it('closes dialog when cancel button is clicked', async () => {
    const user = userEvent.setup();
    render(
      <ConfirmDialog
        title="ConfirmDialog closes"
        description="Are you sure?"
        onConfirm={vi.fn()}
        confirmText="Confirm"
        cancelText="Cancel"
      >
        {(showDialog) => (
          <button onClick={showDialog} className="ds:cursor-pointer">
            Test closing
          </button>
        )}
      </ConfirmDialog>,
    );

    await act(async () => {
      await user.click(screen.getByText('Test closing'));
    });
    await act(async () => {
      await user.click(screen.getByText('Cancel'));
    });

    expect(screen.queryByText('ConfirmDialog closes')).not.toBeInTheDocument();
    expect(screen.queryByText('Are you sure?')).not.toBeInTheDocument();
  });

  it('emits data-testid attributes when testId is provided', async () => {
    const user = userEvent.setup();
    render(
      <ConfirmDialog
        title="IDs"
        description="Desc"
        onConfirm={vi.fn()}
        confirmText="Confirm"
        cancelText="Cancel"
        testId="cd"
      >
        {(showDialog) => (
          <button onClick={showDialog} className="ds:cursor-pointer">
            Open
          </button>
        )}
      </ConfirmDialog>,
    );
    await act(async () => {
      await user.click(screen.getByText('Open'));
    });
    expect(screen.getByTestId('cd')).toBeInTheDocument();
    expect(screen.getByTestId('cd-backdrop')).toBeInTheDocument();
    expect(screen.getByTestId('cd-panel')).toBeInTheDocument();
  });

  describe('on mobile', () => {
    const renderAndOpen = async (content?: React.ReactNode) => {
      const user = userEvent.setup();
      render(
        <ConfirmDialog
          title="Mobile"
          description="Desc"
          content={content}
          onConfirm={vi.fn()}
          confirmText="Confirm"
          cancelText="Cancel"
          testId="cd"
        >
          {(showDialog) => <button onClick={showDialog}>Open</button>}
        </ConfirmDialog>,
      );
      await act(async () => {
        await user.click(screen.getByRole('button', { name: 'Open' }));
      });
      return user;
    };

    it('uses half of the screen height when the content is short', async () => {
      await renderAndOpen();

      await waitFor(() => expect(screen.getByTestId('cd-panel')).toHaveClass('ds:h-[50dvh]'));
      expect(screen.getByTestId('cd-panel')).not.toHaveClass('ds:opacity-0');
    });

    it('uses most of the screen height when the content is tall', async () => {
      const scrollHeight = vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(window.innerHeight);

      try {
        await renderAndOpen();

        await waitFor(() => expect(screen.getByTestId('cd-panel')).toHaveClass('ds:h-[90dvh]'));
        expect(screen.getByTestId('cd-panel')).not.toHaveClass('ds:opacity-0');
      } finally {
        scrollHeight.mockRestore();
      }
    });

    it('measures again when reopened', async () => {
      const scrollHeight = vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(0);

      try {
        const user = await renderAndOpen();
        await waitFor(() => expect(screen.getByTestId('cd-panel')).toHaveClass('ds:h-[50dvh]'));

        await act(async () => {
          await user.click(screen.getByRole('button', { name: 'Cancel' }));
        });
        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

        scrollHeight.mockReturnValue(window.innerHeight);
        await act(async () => {
          await user.click(screen.getByRole('button', { name: 'Open' }));
        });

        await waitFor(() => expect(screen.getByTestId('cd-panel')).toHaveClass('ds:h-[90dvh]'));
      } finally {
        scrollHeight.mockRestore();
      }
    });

    it('becomes visible when its content changes while the height is measured', async () => {
      const Content = ({ onLayout }: { onLayout: () => void }) => {
        React.useLayoutEffect(onLayout);
        return <div>Content</div>;
      };
      const Parent = () => {
        const [, setLayouts] = React.useState(0);
        return (
          <ConfirmDialog
            title="Mobile"
            description="Desc"
            content={<Content onLayout={() => setLayouts((count) => Math.min(count + 1, 3))} />}
            onConfirm={vi.fn()}
            confirmText="Confirm"
            cancelText="Cancel"
            testId="cd"
          >
            {(showDialog) => <button onClick={showDialog}>Open</button>}
          </ConfirmDialog>
        );
      };
      const user = userEvent.setup();
      render(<Parent />);

      await act(async () => {
        await user.click(screen.getByRole('button', { name: 'Open' }));
      });

      await waitFor(() => expect(screen.getByTestId('cd-panel')).toHaveClass('ds:h-[50dvh]'));
      expect(screen.getByTestId('cd-panel')).not.toHaveClass('ds:opacity-0');
    });
  });
});
