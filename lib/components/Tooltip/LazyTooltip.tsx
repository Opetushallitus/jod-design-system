import { isMac, isSafari, matchesFocusVisible } from '@floating-ui/react/utils';
import React from 'react';
import { flushSync } from 'react-dom';

import type { TooltipOptions } from './Tooltip';
import { TooltipContent } from './TooltipContent';
import { TooltipContext } from './TooltipContext';
import { useTooltip } from './utils';

type TooltipState = ReturnType<typeof useTooltip>;

type TriggerProps = React.HTMLAttributes<HTMLElement> & { ref?: React.Ref<HTMLElement> };

type LazyTooltipProps = {
  /** The trigger: a single element that renders a focusable DOM element, e.g. a `<button>`. */
  children: React.ReactElement<TriggerProps>;
  /**
   * Content of the tooltip. When empty, no tooltip is set up at all. The tooltip is aria-hidden and
   * the trigger does not reference it, so the trigger must carry the same information for screen
   * readers itself, e.g. as visually hidden text.
   */
  content?: React.ReactNode;
  /** Delays in milliseconds before the tooltip opens and closes on hover. */
  delay?: TooltipOptions['delay'];
  /** Preferred placement of the tooltip relative to the trigger. */
  placement?: TooltipOptions['placement'];
};

type TooltipEngineProps = {
  /** Options for useTooltip. */
  options: TooltipOptions;
  /** The trigger element. */
  reference: HTMLElement;
  /** Receives the tooltip state whenever it changes, and null when the engine unmounts. */
  onChange: (tooltip: TooltipState | null) => void;
};

/**
 * Runs Floating UI for an activated LazyTooltip and hands its state up to it. It renders nothing
 * itself, so mounting and unmounting it never remounts the trigger.
 */
const TooltipEngine = ({ options, reference, onChange }: TooltipEngineProps) => {
  // Given the trigger up front, Floating UI does not render again to register it.
  const tooltip = useTooltip(options, reference);
  React.useLayoutEffect(() => {
    onChange(tooltip);
  }, [tooltip, onChange]);
  React.useLayoutEffect(
    () => () => {
      onChange(null);
    },
    [onChange],
  );
  return null;
};

/**
 * A tooltip that opens on hover and keyboard focus, for components rendered in large numbers, e.g.
 * Tag. Floating UI is only mounted while the trigger is hovered or focused or the tooltip is open.
 * Until then the trigger costs about as much as the bare element: no Floating UI hooks run, no
 * listeners are registered on window, and mounting it does not render it twice.
 *
 * Hover activation is flushed synchronously in `pointerenter` / `mouseover`, so Floating UI handles
 * the `mouseenter` that follows as usual. A focus that activates it is replayed with the same
 * keyboard-only check as Floating UI's `useFocus`.
 */
export const LazyTooltip = ({ children, content, delay, placement }: LazyTooltipProps) => {
  const [hovered, setHovered] = React.useState(false);
  const [focused, setFocused] = React.useState(false);
  // Taken from the event that sets the tooltip up, so the trigger needs no ref
  const [reference, setReference] = React.useState<HTMLElement | null>(null);
  const [tooltip, setTooltip] = React.useState<TooltipState | null>(null);
  const pendingFocusRef = React.useRef<FocusEvent | null>(null);

  const enabled = Boolean(content);
  const open = tooltip?.open ?? false;
  const engineMounted = enabled && reference !== null && (hovered || focused || open);
  const engine = engineMounted ? tooltip : null;

  const childProps = children.props;

  // The focus that activated the tooltip reached the trigger before Floating UI was mounted.
  React.useEffect(() => {
    const event = pendingFocusRef.current;
    const element = engine?.elements.domReference;
    if (!engine || !event || !element) {
      return;
    }
    pendingFocusRef.current = null;
    if (engine.open || element.ownerDocument.activeElement !== element) {
      return;
    }
    // The same check as Floating UI's useFocus: only keyboard focus opens the tooltip. Safari does
    // not match :focus-visible when focus came from outside the document.
    if ((isMac() && isSafari() && !event.relatedTarget) || matchesFocusVisible(element)) {
      engine.context.onOpenChange(true, event, 'focus');
    }
  }, [engine]);

  let trigger = children;
  if (enabled) {
    const activateOnHover = (event: React.SyntheticEvent<HTMLElement>) => {
      if (!hovered) {
        const element = event.currentTarget;
        flushSync(() => {
          setReference(element);
          setHovered(true);
        });
      }
    };

    // Each handler calls the trigger's own handler first.
    const triggerProps: TriggerProps = {
      onPointerEnter: (event) => {
        childProps.onPointerEnter?.(event);
        activateOnHover(event);
      },
      // Fallback for environments without pointer events. React fires it on `mouseover`, which
      // precedes the `mouseenter` Floating UI listens to.
      onMouseEnter: (event) => {
        childProps.onMouseEnter?.(event);
        activateOnHover(event);
      },
      onMouseLeave: (event) => {
        childProps.onMouseLeave?.(event);
        setHovered(false);
      },
      // A touch that turns into scrolling: no mouse events follow to end the hover.
      onPointerCancel: (event) => {
        childProps.onPointerCancel?.(event);
        setHovered(false);
      },
      onFocus: (event) => {
        childProps.onFocus?.(event);
        setReference(event.currentTarget);
        setFocused(true);
      },
      onBlur: (event) => {
        childProps.onBlur?.(event);
        const element = event.currentTarget;
        // Focus left the window, e.g. to another browser tab, and returns to the trigger with it.
        if (!event.relatedTarget && element.ownerDocument.activeElement === element) {
          return;
        }
        setFocused(false);
      },
    };
    if (engine) {
      trigger = React.cloneElement(
        children,
        engine.getReferenceProps({
          ...childProps,
          ...triggerProps,
          // The tooltip is aria-hidden and the trigger carries its text, so it does not describe the trigger.
          'aria-describedby': childProps['aria-describedby'],
        }) as TriggerProps,
      );
    } else {
      trigger = React.cloneElement(children, {
        ...triggerProps,
        // Floating UI's useFocus misses this focus, as it is mounted only in response to it.
        onFocus: (event) => {
          pendingFocusRef.current = event.nativeEvent;
          triggerProps.onFocus?.(event);
        },
      });
    }
  }

  // The trigger keeps the same position whether or not the engine and the content are rendered, so
  // React never remounts it: it keeps focus and hover when the tooltip is set up or torn down.
  return (
    <>
      {engineMounted && (
        <TooltipEngine
          options={{ placement, delay, clickToToggle: false }}
          reference={reference}
          onChange={setTooltip}
        />
      )}
      {trigger}
      {engine && (
        <TooltipContext.Provider value={engine}>
          <TooltipContent>{content}</TooltipContent>
        </TooltipContext.Provider>
      )}
    </>
  );
};
