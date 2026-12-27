// @ts-check

// taken from github.com/carbon-design-system/carbon/packages/react/src/internal/keyboard/navigation.js
export const selectorTabbable = `
  a[href]:not([tabindex='-1']), area[href]:not([tabindex='-1']),
  input:not([disabled]):not([tabindex='-1']),
  button:not([disabled]):not([tabindex='-1']),select:not([disabled]):not([tabindex='-1']),
  textarea:not([disabled]):not([tabindex='-1']),
  iframe, object, embed, *[tabindex]:not([tabindex='-1']):not([disabled]), *[contenteditable=true]
`;

/**
 * Trap Tab/Shift+Tab focus within `container`. Call on Tab keydown; always
 * calls `event.preventDefault()`.
 *
 * @param {Object} options
 * @param {Element} options.container - Element whose tabbable descendants form the focus loop.
 * @param {KeyboardEvent} options.event - The Tab keydown event.
 * @returns {void}
 */
export function trapFocus({ container, event }) {
  const tabbable = /** @type {HTMLElement[]} */ (
    Array.from(container.querySelectorAll(selectorTabbable))
  ).filter((node) => {
    // One call answers display/visibility for the element and its ancestors
    // without materialising a computed-style object per candidate.
    if (typeof node.checkVisibility === "function") {
      return node.checkVisibility({
        visibilityProperty: true,
        // Older name of the same option (Chrome 105 to 120).
        checkVisibilityCSS: true,
      });
    }

    // Geometry first: `getComputedStyle` forces a style recalc. A zero size
    // only counts beside a non-null `offsetParent`, which is null for a
    // `position: fixed` element, inside a `display: none` ancestor, and for
    // every element in jsdom.
    if (
      node.offsetParent !== null &&
      node.offsetWidth === 0 &&
      node.offsetHeight === 0
    ) {
      return false;
    }

    // `visibility: hidden` elements keep their layout box, so this can only
    // be detected via computed style, not geometry.
    if (getComputedStyle(node).visibility === "hidden") return false;
    // `display: none` isn't inherited, so ask each ancestor.
    // Only an element with no `offsetParent` can be inside one that is hidden.
    /** @type {Element | null} */
    let el = node.offsetParent === null ? node : null;
    while (el && el !== container) {
      if (getComputedStyle(el).display === "none") return false;
      el = el.parentElement;
    }
    return true;
  });

  if (tabbable.length === 0) {
    event.preventDefault();
    return;
  }

  let index = tabbable.indexOf(
    /** @type {HTMLElement} */ (document.activeElement),
  );
  if (index === -1) {
    const active = document.activeElement;
    if (active && active !== container && container.contains(active)) {
      // Focus is on an element that is not a tab stop, such as a heading
      // given `tabindex="-1"` so it can take focus. Carry on from its place
      // in the document, as the browser does, instead of from the start.
      let preceding = -1;
      for (let i = 0; i < tabbable.length; i++) {
        if (
          tabbable[i].compareDocumentPosition(active) &
          Node.DOCUMENT_POSITION_FOLLOWING
        )
          preceding = i;
      }
      index = event.shiftKey ? preceding + 1 : preceding;
    } else {
      index = event.shiftKey ? tabbable.length : -1;
    }
  }

  index += event.shiftKey ? -1 : 1;
  index = (index + tabbable.length) % tabbable.length;

  tabbable[index].focus();
  event.preventDefault();
}
