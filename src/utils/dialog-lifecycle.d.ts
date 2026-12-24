import type { OutsideDismiss } from "./outside-dismiss.js";

export interface DialogLifecycle {
  close: (trigger: string) => void;
  outsideDismiss: OutsideDismiss;
  /** Call it in `onMount`, and what it returns on destroy. */
  setMounted: () => () => void;
  syncOpen: (open: boolean) => void;
  /** Pass the container's `transitionend`; a `transform` one ends an open or a close. */
  transitionEnd: (event: TransitionEvent) => void;
}

export interface DialogLifecycleOptions {
  dispatch: (name: string, detail?: object, opts?: object) => boolean;
  setOpen: (open: boolean) => void;
  preventCloseOnClickOutside: () => boolean | undefined;
  passive: () => boolean;
  saveFocusReturn: () => void;
  restoreFocusReturn: () => void;
  getContainer: () => Element | null;
  /** The dialog element, when it is not the container. */
  getDialog?: () => Element | null;
  /** Whether the dialog keeps the user from the rest of the page. */
  isModal?: () => boolean;
  focus: () => void;
  getOpen: () => boolean;
  /** Called once when an open or a close ends, by `transitionend` or by its duration. */
  onSettle?: (open: boolean) => void;
}

/** Shared open/close lifecycle for `Modal` and `ComposedModal`. */
export function createDialogLifecycle(
  options: DialogLifecycleOptions,
): DialogLifecycle;

/**
 * Carbon v11's outside-click rule: a passive dialog closes unless
 * `preventCloseOnClickOutside` is `true`; a transactional one stays open
 * unless it is explicitly `false`.
 */
export function closesOnOutsideClick(
  preventCloseOnClickOutside: boolean | undefined,
  passive: boolean,
): boolean;
