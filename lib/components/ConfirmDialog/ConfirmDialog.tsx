import { Description, Dialog, DialogPanel, DialogTitle } from '@headlessui/react';
import { AnimatePresence, motion } from 'motion/react';
import React from 'react';
import { JSX } from 'react/jsx-runtime';

import { useMediaQueries } from '../../hooks/useMediaQueries';
import { useOnChange } from '../../hooks/useOnChange';
import { applyReducedMotionPreference } from '../../motion';
import { type AnimationMode, getModalAnimations, tidyClasses as tc } from '../../utils';
import { Button } from '../Button/Button';

// Must run before Motion's first animation, which starts during mount.
applyReducedMotionPreference();

type Variant = 'normal' | 'destructive';

type FooterProps =
  | {
      footer?: never;

      onConfirm: () => void;
      confirmText: string;
      variant?: Variant;
      cancelText: string;
    }
  | {
      footer: (closeDialog: () => void) => React.ReactNode;

      onConfirm?: never;
      confirmText?: never;
      variant?: never;
      cancelText?: never;
    };

export type ConfirmDialogProps = {
  children: (showDialog: () => void) => JSX.Element;
  title: string | React.ReactNode;
  description: string | React.ReactNode;
  content?: React.ReactNode;
  /** Animation mode for stacked dialogs. Defaults to 'single' for backward compatibility. */
  animationMode?: AnimationMode;
  /** Callback invoked when dialog is closed (both cancel and confirm actions) */
  onClose?: () => void;
  /** Whether this dialog should render a backdrop. Only the bottom-most dialog in a stack should render backdrop. Defaults to true for backward compatibility. */
  shouldRenderBackdrop?: boolean;
} & FooterProps & { testId?: string };

/** Confirm dialogs are used to confirm an action before proceeding. They appear over the interface and block further interactions. */
export const ConfirmDialog = ({
  children,
  title,
  description,
  content,
  footer,
  onConfirm,
  confirmText,
  variant = 'normal',
  cancelText,
  testId,
  animationMode = 'single',
  onClose,
  shouldRenderBackdrop = true,
}: ConfirmDialogProps) => {
  const [isOpen, setIsOpen] = React.useState(false);
  const id = React.useId();
  const { sm } = useMediaQueries();
  const panelRef = React.useRef<HTMLElement | null>(null);
  // Dialog mounts the panel through a portal a render after opening, so measuring must wait for it to mount
  const [panelMounted, setPanelMounted] = React.useState(false);
  const setPanel = React.useCallback((element: HTMLElement | null) => {
    panelRef.current = element;
    setPanelMounted(!!element);
  }, []);
  const [mobileHeight, setMobileHeight] = React.useState<'50dvh' | '90dvh'>('50dvh');
  const [isMeasuring, setIsMeasuring] = React.useState(false);
  const [measureRequest, setMeasureRequest] = React.useState(0);

  const getTestId = (suffix: string) => (testId ? `${testId}-${suffix}` : suffix);
  const contentPadding = 'ds:px-5 ds:sm:px-9';

  // Measure again on mobile when the dialog opens or its content changes, and reset when switching to desktop. Set
  // while rendering, so that the measuring render replaces the current one instead of following it.
  useOnChange([isOpen, sm, content, footer], () => {
    if (!sm && isOpen) {
      setIsMeasuring(true);
      setMeasureRequest((count) => count + 1);
    } else if (sm) {
      setMobileHeight('50dvh');
      setIsMeasuring(false);
    }
  });

  // Measure after the DOM has been updated with the measuring classes
  React.useLayoutEffect(() => {
    if (isMeasuring && panelRef.current) {
      const naturalHeight = panelRef.current.scrollHeight;
      const smallHeightThreshold = window.innerHeight * 0.5;

      const height = naturalHeight > smallHeightThreshold ? '90dvh' : '50dvh';
      setMobileHeight(height);
      setIsMeasuring(false);
    }
  }, [isMeasuring, panelMounted, measureRequest]);

  // Determine panel height classes based on mobile state
  const getPanelHeightClasses = () => {
    if (isMeasuring) {
      return 'ds:max-h-[90dvh] ds:opacity-0 ds:sm:opacity-100';
    }
    if (mobileHeight === '50dvh') {
      return 'ds:h-[50dvh] ds:opacity-100 ds:sm:h-auto';
    }
    if (mobileHeight === '90dvh') {
      return 'ds:h-[90dvh] ds:opacity-100 ds:sm:h-auto';
    }
    return '';
  };

  const showDialog = () => {
    setIsOpen(true);
  };

  const hideDialog = () => {
    setIsOpen(false);
    onClose?.();
  };

  const confirmHandler = () => {
    onConfirm?.();
    hideDialog();
  };

  const descriptionTag = React.useMemo(() => (typeof description === 'string' ? undefined : 'div'), [description]);

  // Calculate animations based on animation mode and device type
  const { panelAnimations, backdropAnimations } = getModalAnimations(animationMode, !sm);
  return (
    <>
      {children(showDialog)}
      <AnimatePresence>
        {isOpen && (
          <Dialog
            aria-labelledby={`ds-confirm-dialog-title-${id}`}
            id={`ds-confirm-dialog-${id}`}
            open={isOpen}
            onClose={() => {
              /* unused on purpose to prevent close on ESC or clicking the dimmed area */
            }}
            className="ds:relative ds:z-50"
            data-testid={testId}
            static
          >
            {/* Backdrop - only render if backdropAnimations is not null AND shouldRenderBackdrop is true */}
            {backdropAnimations && shouldRenderBackdrop && (
              <motion.div
                initial={backdropAnimations.initial}
                animate={backdropAnimations.animate}
                exit={backdropAnimations.exit}
                className="ds:fixed ds:inset-0 ds:bg-black/30"
                aria-hidden
                data-testid={getTestId('backdrop')}
              />
            )}
            <div className="ds:fixed ds:inset-0 ds:flex ds:w-screen ds:sm:py-[96px]">
              <div className="ds:flex ds:w-full ds:items-end ds:sm:items-center ds:justify-center ds:h-full">
                <DialogPanel
                  ref={setPanel}
                  id={`ds-confirm-dialog-panel-${id}`}
                  as={motion.div}
                  initial={panelAnimations.initial}
                  animate={panelAnimations.animate}
                  exit={panelAnimations.exit}
                  className={tc([
                    'ds:flex',
                    'ds:flex-col',
                    'ds:bg-bg-gray',
                    'ds:overflow-hidden',
                    'ds:rounded-t-xl',
                    'ds:sm:rounded-lg',
                    'ds:transition-opacity',
                    'ds:duration-0',
                    'ds:min-h-[270px]',
                    'ds:w-[630px]',
                    'ds:sm:max-h-[80dvh]',
                    getPanelHeightClasses(),
                  ])}
                  data-testid={getTestId('panel')}
                >
                  <div className="ds:flex ds:flex-col ds:flex-1 ds:min-h-0 ds:max-w-[640px] ds:text-primary-gray">
                    <div className={tc(['ds:pt-6', 'ds:sm:pt-7', 'ds:pb-5', contentPadding])}>
                      <DialogTitle
                        id={`ds-confirm-dialog-title-${id}`}
                        className="ds:sm:text-[32px] ds:text-[20px] ds:sm:leading-8 ds:leading-[26px] ds:font-semibold"
                        data-testid={getTestId('title')}
                      >
                        {title}
                      </DialogTitle>
                    </div>
                    <div
                      className={tc([
                        'ds:overflow-y-auto',
                        'ds:flex',
                        'ds:flex-col',
                        contentPadding,
                        'ds:pb-6',
                        'ds:sm:pb-9',
                      ])}
                      data-testid={getTestId('content')}
                    >
                      <Description as={descriptionTag} className="ds:text-body-sm ds:sm:text-body-md ds:font-arial">
                        {description}
                      </Description>
                      {content && <div className="ds:mt-5">{content}</div>}
                    </div>
                  </div>

                  <div className="ds:shrink-0 ds:overflow-x-auto ds:overflow-y-hidden ds:bg-bg-gray-2">
                    <div
                      className="ds:flex ds:flex-row ds:gap-5 ds:px-6 ds:py-4 ds:sm-py-5 ds:sm:px-9 ds:justify-end"
                      data-testid={getTestId('footer')}
                    >
                      {footer ? (
                        footer(hideDialog)
                      ) : (
                        <>
                          <Button
                            size={sm ? 'lg' : 'sm'}
                            label={cancelText}
                            onClick={hideDialog}
                            testId={getTestId('cancel-button')}
                          />
                          <Button
                            size={sm ? 'lg' : 'sm'}
                            label={confirmText}
                            onClick={confirmHandler}
                            variant={variant === 'destructive' ? 'red-delete' : 'white'}
                            testId={getTestId('confirm-button')}
                          />
                        </>
                      )}
                    </div>
                  </div>
                </DialogPanel>
              </div>
            </div>
          </Dialog>
        )}
      </AnimatePresence>
    </>
  );
};
