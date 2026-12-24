// @ts-check
import { getAnnouncer } from "./announcer.js";

const skipped =
  'button, [aria-hidden="true"], .bx--progress-bar, .bx--notification-queue__progress';

let count = 0;

/**
 * What a screen reader would read of the notification, without its buttons
 * and without a progress bar, whose text can change many times a second.
 * @param {HTMLElement} node
 * @returns {string}
 */
function readText(node) {
  const walker = node.ownerDocument.createTreeWalker(node, 4 /* SHOW_TEXT */);
  /** @type {string[]} */
  const parts = [];
  while (walker.nextNode()) {
    const { data, parentElement } = /** @type {Text} */ (walker.currentNode);
    if (parentElement?.closest(skipped)) continue;
    parts.push(data);
  }
  return parts
    .join(" ")
    .replace(/\s+/g, " ")
    .replace(/ ([.,:;!?])/g, "$1")
    .trim();
}

/**
 * Action: say a notification through the shared live region while `enabled`,
 * when it appears and when its text changes. A live region that enters the
 * page with its text already in it can go unheard, so the notification
 * must not be one itself.
 * @param {HTMLElement} node
 * @param {boolean} enabled
 * @returns {{ update: (enabled: boolean) => void, destroy: () => void }}
 */
export function announceNotification(node, enabled) {
  const channel = `ccs-notification-${++count}`;
  const announcer = getAnnouncer(node.ownerDocument);
  let said = "";
  /** @type {MutationObserver | undefined} */
  let observer;

  function say() {
    const text = readText(node);
    if (text === said) return;
    said = text;
    // An open modal dialog hides the rest of the page, so the message has to
    // be where the user is, not where the notification is.
    const active = node.ownerDocument.activeElement;
    announcer.announce(text, { channel, source: active ?? node });
  }

  function stop() {
    observer?.disconnect();
    observer = undefined;
  }

  /** @param {boolean} next */
  function update(next) {
    if (next === !!observer) return;
    if (!next) {
      stop();
      return;
    }
    say();
    observer = new MutationObserver(say);
    observer.observe(node, {
      characterData: true,
      childList: true,
      subtree: true,
    });
  }

  update(enabled);

  return {
    update,
    destroy() {
      stop();
      announcer.clear(channel);
    },
  };
}
