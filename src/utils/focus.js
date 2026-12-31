// @ts-check
import { tick } from "svelte";
import { keepClosed } from "./closed-focus.js";
import { selectorTabbable } from "./trap-focus.js";

/**
 * @typedef {HTMLElement | null | undefined | (() => HTMLElement | null | undefined)} FocusReturnTarget
 */

const selectorFirstInput =
  'input:not([type="hidden"]):not([disabled]):not([tabindex="-1"]), textarea:not([disabled]):not([tabindex="-1"]), select:not([disabled]):not([tabindex="-1"]), button[role="combobox"]:not([disabled]):not([aria-disabled="true"]):not([tabindex="-1"])';

/**
 * Tab enters a radio group at its checked radio, so focus does too.
 *
 * @param {Element | null} node
 * @param {Element} container
 */
function checkedRadio(node, container) {
  if (!(node instanceof HTMLInputElement) || node.type !== "radio") return node;
  for (const radio of container.querySelectorAll(
    'input[type="radio"]:checked:not([disabled])',
  )) {
    if (
      radio instanceof HTMLInputElement &&
      radio.name === node.name &&
      radio.form === node.form &&
      node.name
    )
      return radio;
  }
  return node;
}

/**
 * Resolve initial dialog focus: `selectorPrimaryFocus`, then the first form
 * input (a Dropdown's button too, and the checked radio of a group), then the
 * first `fallbacks` entry that is set and not disabled.
 * Returns `null` when `selectorPrimaryFocus` is null or no target is found.
 *
 * @param {Object} options
 * @param {Element | null | undefined} options.container - Dialog container to search within.
 * @param {string | null} [options.selectorPrimaryFocus] - Preferred focus target selector; `null` to focus nothing.
 * @param {Array<Element | null | undefined>} [options.fallbacks] - Fallback elements if no selector or input matches.
 * @returns {HTMLElement | null}
 */
export function initialFocus({
  container,
  selectorPrimaryFocus = "[data-modal-primary-focus]",
  fallbacks = [],
}) {
  if (selectorPrimaryFocus == null || container == null) return null;
  const node =
    container.querySelector(selectorPrimaryFocus) ||
    checkedRadio(container.querySelector(selectorFirstInput), container) ||
    fallbacks.find((el) => el && !el.matches(":disabled")) ||
    null;
  return /** @type {HTMLElement | null} */ (node);
}

/**
 * The element the library is moving focus to on its own, while it moves.
 * @type {Element | null}
 */
let quietTarget = null;

/**
 * Move focus to `target` on the library's own initiative: a dialog's first
 * focus, or focus returned to a trigger as its panel closes. The user did
 * not ask for the target's tooltip, so a tooltip on `target` stays closed
 * until the next pointer enter or focus (see `isQuietFocus`).
 *
 * @param {HTMLElement} target
 * @param {FocusOptions} [options]
 * @returns {void}
 */
export function focusQuietly(target, options) {
  quietTarget = target;
  try {
    target.focus(options);
  } finally {
    quietTarget = null;
  }
}

/**
 * Give a dialog's first target focus quietly, and try once more on the next
 * frame if focus did not land in the dialog. WebKit refuses to focus an
 * element created in the same update that makes its dialog visible: it
 * inherits the dialog's `visibility: hidden` until the next frame. The retry
 * is skipped once the dialog closes or focus has landed inside it.
 *
 * @param {HTMLElement} target
 * @param {Object} options
 * @param {Element | null | undefined} options.container - The dialog.
 * @param {() => boolean} options.isOpen
 * @param {FocusOptions} [options.focusOptions]
 * @returns {void}
 */
export function focusFirstQuietly(target, { container, isOpen, focusOptions }) {
  focusQuietly(target, focusOptions);
  if (container?.contains(document.activeElement)) return;
  requestAnimationFrame(() => {
    if (!isOpen() || !target.isConnected) return;
    if (container?.contains(document.activeElement)) return;
    focusQuietly(target, focusOptions);
  });
}

/**
 * Whether focus is moving to `node` through `focusQuietly`. Call it from a
 * `focus` listener, which runs while focus moves.
 *
 * @param {Element | null | undefined} node
 * @returns {boolean}
 */
export function isQuietFocus(node) {
  return node != null && node === quietTarget;
}

/**
 * Move focus to a field after its value was put back. A field that opens on
 * focus, such as a date picker, stays closed: see `isClosedFocus`. A dialog's
 * first focus doesn't use this, so a date there opens.
 *
 * @param {HTMLElement} target
 * @param {FocusOptions} [options]
 * @returns {void}
 */
export function focusClosed(target, options) {
  keepClosed(target, () => focusQuietly(target, options));
}

const TYPES_WITHOUT_KEYBOARD =
  /^(button|checkbox|color|file|image|radio|range|reset|submit)$/;

/**
 * Whether focus in `node` opens the keyboard of a phone.
 *
 * @param {Element} node
 * @returns {boolean}
 */
export function opensKeyboard(node) {
  if (node instanceof HTMLTextAreaElement) return !node.readOnly;
  if (node instanceof HTMLInputElement) {
    return (
      !node.readOnly &&
      node.inputMode !== "none" &&
      !TYPES_WITHOUT_KEYBOARD.test(node.type)
    );
  }
  return node instanceof HTMLElement && node.isContentEditable;
}

/**
 * The element the last pointer press landed on, until the next key press.
 * @type {EventTarget | null}
 */
let pressTarget = null;

if (typeof document !== "undefined") {
  /** @param {Event} event */
  const press = (event) => {
    pressTarget = event.target;
  };
  document.addEventListener("pointerdown", press, true);
  document.addEventListener("mousedown", press, true);
  document.addEventListener(
    "keydown",
    () => {
      pressTarget = null;
    },
    true,
  );
}

/**
 * Whether focus on `node` came from a pointer press on it, with no key
 * pressed since. A tooltip ignores that focus, as Carbon React's does
 * (`focusByMouse`), so it closes when the pointer leaves.
 *
 * @param {Element | null | undefined} node
 * @returns {boolean}
 */
export function isPointerFocus(node) {
  return (
    node != null && pressTarget instanceof Node && node.contains(pressTarget)
  );
}

/**
 * Save focus before an overlay opens and restore it on close when the element
 * is still connected. With nothing focused, it saves the control a pointer
 * last pressed (Safari does not focus a clicked button). Pass the overlay as
 * `region` to skip the restore when focus has already moved outside it (e.g. a
 * close handler opened another dialog). Pass `returnTo`, an element or a
 * function returning one, to focus instead of the saved element. A function
 * runs once per restore. When `returnTo` resolves to no element in the page,
 * focus goes to the saved element.
 *
 * @returns {{ save: () => void; restore: (region?: Element | null, returnTo?: FocusReturnTarget) => void }}
 */
export function restoreFocus() {
  /** @type {HTMLElement | null} */
  let prevFocus = null;
  // A restore runs once per save: a later one (the closing transition's
  // timer after `transitionend`) must not run `returnTo` again.
  let saved = false;
  return {
    save() {
      // Also runs while rendering an open overlay on the server.
      if (typeof document === "undefined") return;
      saved = true;
      const active = document.activeElement;
      prevFocus = active instanceof HTMLElement ? active : null;
      // Safari does not focus a button on click, so `<body>` holds focus when
      // a click opens the overlay. Return to the control that was pressed.
      if (!active || active === document.body) {
        const pressed =
          pressTarget instanceof Element
            ? pressTarget.closest(selectorTabbable)
            : null;
        if (pressed instanceof HTMLElement && pressed.isConnected)
          prevFocus = pressed;
      }
    },
    restore(region, returnTo) {
      if (!saved) return;
      saved = false;
      const previous = prevFocus;
      prevFocus = null;
      const preferred = typeof returnTo === "function" ? returnTo() : returnTo;
      const target = preferred?.isConnected ? preferred : previous;
      if (!target?.isConnected) return;
      // A modal `<dialog>` over this overlay (a Dialog that closes both)
      // keeps the rest of the page inert while it fades out, so focus
      // can't reach `target` yet; return it once that dialog has closed.
      const blocker = modalDialogOutside(region, target);
      if (blocker) {
        blocker.addEventListener(
          "close",
          () => {
            if (focusIsFree(region) || document.activeElement === previous)
              focusQuietly(target);
          },
          { once: true },
        );
        return;
      }
      // A native `<dialog>` puts focus back on its opener before `close`
      // fires, so focus on the saved element is still free for `returnTo`.
      const onPrevious =
        target !== previous && document.activeElement === previous;
      if (region === undefined || onPrevious || focusIsFree(region))
        focusQuietly(target);
    },
  };
}

/**
 * The open modal `<dialog>` that makes `target` inert, unless it is
 * `region` or inside it. `:modal` throws in a browser without it, which
 * then has no such dialog to wait for.
 *
 * @param {Element | null | undefined} region
 * @param {Element} target
 * @returns {HTMLDialogElement | null}
 */
function modalDialogOutside(region, target) {
  /** @type {Element | null} */
  let dialog = null;
  try {
    dialog = document.querySelector("dialog:modal");
  } catch {
    return null;
  }
  if (!(dialog instanceof HTMLDialogElement)) return null;
  if (region?.contains(dialog) || dialog.contains(target)) return null;
  return dialog;
}

/**
 * Whether focus was dropped to `<body>` or is still inside `region`, i.e.
 * nothing else has claimed it since `region` started closing.
 *
 * @param {Element | null | undefined} region
 * @returns {boolean}
 */
export function focusIsFree(region) {
  const active = document.activeElement;
  return (
    !active ||
    active === document.body ||
    !!region?.contains(active) ||
    // An overlay closing over this one (a confirm prompt, or a Tearsheet,
    // that closes both) still holds focus while it fades out, but is
    // leaving, so it can't keep it: without this, the dialog under it
    // skips its restore and the overlay then aims focus into the hidden
    // dialog, dropping it to <body>.
    !!active.closest(CLOSING_OVERLAY)
  );
}

/**
 * Overlays that hold focus while they close: a `Modal`, `ComposedModal`
 * or `ConfirmModal` (`.bx--modal`) and a `Tearsheet` drop `is-visible` as
 * they start closing, and a closed `<dialog>` (`Dialog`) can keep focus
 * until the browser moves it. A closing `SidePanel` or `Loading` overlay
 * turns inert, and an `InterstitialScreen` unmounts, which drops their
 * focus to `<body>`. A modal `<dialog>` still fading out keeps the page
 * inert, so `restoreFocus` waits for its `close` event.
 */
export const CLOSING_OVERLAY =
  ".bx--modal:not(.is-visible), .bx--tearsheet:not(.is-visible), dialog:not([open])";

/**
 * Move focus to `target` after a close or removal, unless something else
 * already took it. Only acts when focus was dropped to `<body>` or is still
 * inside `region` (the popup or row being closed), so a consumer handler that
 * moved focus elsewhere wins. Checks at call time, so call it after any
 * `tick()` the close needs.
 *
 * @param {HTMLElement | null | undefined} target
 * @param {Element | null | undefined} [region]
 * @returns {void}
 */
export function returnFocus(target, region) {
  if (!focusIsFree(region)) return;
  if (target?.isConnected) focusQuietly(target, { preventScroll: true });
}

/**
 * Return focus to a trigger when its panel closes while holding focus, however
 * it closed (including a consumer setting `open` to false from an item's
 * handler). Call the returned function from a `$:` block with the open state:
 * it checks focus before the panel unmounts and moves it after.
 *
 * @param {() => HTMLElement | null | undefined} getTrigger
 * @param {() => Element | null | undefined} getPanel
 * @returns {(open: boolean) => void}
 */
export function returnFocusOnClose(getTrigger, getPanel) {
  let wasOpen = false;
  return (open) => {
    const panel = getPanel();
    if (wasOpen && !open && panel?.contains(document.activeElement)) {
      tick().then(() => returnFocus(getTrigger(), panel));
    }
    wasOpen = open;
  };
}
