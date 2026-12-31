export function initialFocus(options: {
  container: Element | null | undefined;
  selectorPrimaryFocus?: string | null;
  fallbacks?: Array<Element | null | undefined>;
}): HTMLElement | null;

/**
 * Move focus to `target` on the library's own initiative, such as a
 * dialog's first focus or focus returned to a trigger. A tooltip on
 * `target` stays closed.
 */
export function focusQuietly(target: HTMLElement, options?: FocusOptions): void;

/**
 * Give a dialog's first target focus quietly, and try once more on the next
 * frame if focus did not land in the dialog (WebKit, for an element created
 * in the update that opens it).
 */
export function focusFirstQuietly(
  target: HTMLElement,
  options: {
    container: Element | null | undefined;
    isOpen: () => boolean;
    focusOptions?: FocusOptions;
  },
): void;

/** Whether focus is moving to `node` through `focusQuietly`. */
export function isQuietFocus(node: Element | null | undefined): boolean;

/**
 * Move focus to a field after its value was put back. A field that opens on
 * focus, such as a date picker, stays closed.
 */
export function focusClosed(target: HTMLElement, options?: FocusOptions): void;

/** Whether focus in `node` opens the keyboard of a phone. */
export function opensKeyboard(node: Element): boolean;

/**
 * Whether focus on `node` came from a pointer press on it, with no key
 * pressed since. A tooltip ignores that focus, so it closes when the
 * pointer leaves.
 */
export function isPointerFocus(node: Element | null | undefined): boolean;

export type FocusReturnTarget =
  HTMLElement | null | undefined | (() => HTMLElement | null | undefined);

/**
 * Overlays that hold focus while they fade out; focus inside one counts as
 * free for the overlay under it.
 */
export const CLOSING_OVERLAY: string;

export function restoreFocus(): {
  save(): void;
  restore(region?: Element | null, returnTo?: FocusReturnTarget): void;
};

/** Whether focus was dropped to `<body>` or is still inside `region`. */
export function focusIsFree(region: Element | null | undefined): boolean;

export function returnFocus(
  target: HTMLElement | null | undefined,
  region?: Element | null,
): void;

export function returnFocusOnClose(
  getTrigger: () => HTMLElement | null | undefined,
  getPanel: () => Element | null | undefined,
): (open: boolean) => void;
