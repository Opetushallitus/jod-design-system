import {
  arrow,
  autoUpdate,
  flip,
  offset,
  safePolygon,
  shift,
  useClick,
  useDismiss,
  useFloating,
  useFocus,
  useHover,
  useInteractions,
  useRole,
  type ElementProps,
  type FloatingContext,
} from '@floating-ui/react';
import React from 'react';

import { TooltipOptions } from './Tooltip';
import { TooltipContext } from './TooltipContext';

export const ARROW_HEIGHT = 8;
export const GAP = 0;
const BORDER_RADIUS_OFFSET = 18;

/**
 * Keeps a tooltip that a touch tap opened open until a tap elsewhere, when it does not open on click.
 *
 * A tap opens it through useHover, as the browser sends `mouseenter` before the click. Some browsers
 * (Chromium on Linux) also send `mouseleave` right after the click, which would close it again at once.
 * Opening it as a click makes useHover ignore that `mouseleave`, and useDismiss still closes it on a
 * tap elsewhere. Mouse and keyboard clicks are left alone. With `clickToToggle`, useClick does this.
 */
function useStickyTouchTap(context: FloatingContext, enabled: boolean): ElementProps {
  const pointerTypeRef = React.useRef<string | undefined>(undefined);
  return React.useMemo(
    () =>
      enabled
        ? {
            reference: {
              onPointerDown(event) {
                pointerTypeRef.current = event.pointerType;
              },
              onClick(event) {
                if (pointerTypeRef.current === 'touch') {
                  context.onOpenChange(true, event.nativeEvent, 'click');
                }
                pointerTypeRef.current = undefined;
              },
            },
          }
        : {},
    [enabled, context],
  );
}

/**
 * @param reference The trigger element, when it is known up front (see LazyTooltip). Otherwise the
 * trigger registers itself with `refs.setReference`, which renders the tooltip again once mounted.
 */
export function useTooltip(
  {
    initialOpen = false,
    placement = 'top',
    open: controlledOpen,
    onOpenChange: setControlledOpen,
    clickToToggle = true,
    delay = { open: 0, close: 150 },
  }: TooltipOptions = {},
  reference?: Element | null,
) {
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(initialOpen);
  const arrowRef = React.useRef(null);

  const open = controlledOpen ?? uncontrolledOpen;
  const setOpen = setControlledOpen ?? setUncontrolledOpen;

  // Memoized: useFloating deep-compares the middleware on every render, and for new middleware
  // objects that comparison stringifies each middleware function.
  const middleware = React.useMemo(
    () => [
      offset(ARROW_HEIGHT + GAP),
      flip({
        crossAxis: placement.includes('-'),
        fallbackAxisSideDirection: 'start',
        padding: 5,
      }),
      shift({ padding: 5 }),
      arrow({
        element: arrowRef,
        padding: BORDER_RADIUS_OFFSET,
      }),
    ],
    [placement],
  );

  const data = useFloating({
    placement,
    open,
    onOpenChange: setOpen,
    whileElementsMounted: autoUpdate,
    middleware,
    ...(reference && { elements: { reference } }),
  });

  const context = data.context;

  const hover = useHover(context, {
    move: false,
    enabled: controlledOpen == null,
    delay,
    handleClose: safePolygon({ buffer: 4 }),
  });

  const focus = useFocus(context, {
    enabled: controlledOpen == null,
  });

  const dismiss = useDismiss(context);
  const role = useRole(context, { role: 'tooltip' });
  const click = useClick(context, {
    enabled: clickToToggle && controlledOpen == null,
  });
  const touchTap = useStickyTouchTap(context, !clickToToggle && controlledOpen == null);
  const interactions = useInteractions([hover, focus, click, touchTap, dismiss, role]);

  return React.useMemo(
    () => ({
      open,
      setOpen,
      arrowRef,
      ...interactions,
      ...data,
    }),
    [open, setOpen, interactions, data],
  );
}

export const useTooltipContext = () => {
  const context = React.useContext(TooltipContext);

  if (context == null) {
    throw new Error('Tooltip components must be wrapped in <Tooltip />');
  }

  return context;
};
