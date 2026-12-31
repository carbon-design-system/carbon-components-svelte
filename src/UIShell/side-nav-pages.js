// @ts-check
import { noop } from "../utils/noop.js";

const ICON =
  ".bx--side-nav__icon:not(.bx--side-nav__submenu-chevron) > :first-child";
const HEADER_NAV = ".bx--side-nav__header-navigation";

/** @param {Element} node */
const textOf = (node) => (node.textContent ?? "").trim().replace(/\s+/g, " ");

/**
 * The links of a side nav, in order, each with the names of the menus it is
 * in. They come from the page itself, so a slotted text or icon counts too.
 * @param {HTMLElement} root
 * @returns {import("./side-nav-pages.js").SideNavPage[]}
 */
export function readPages(root) {
  // The links of the header are in the nav at every width, but hidden
  // where the header shows them.
  const headerNav = root.querySelector(HEADER_NAV);
  const headerHidden =
    headerNav !== null && getComputedStyle(headerNav).display === "none";
  const pages = [];
  for (const link of root.querySelectorAll("a")) {
    if (!link.hasAttribute("href") || link.hasAttribute("aria-haspopup")) {
      continue;
    }
    if (headerHidden && headerNav?.contains(link)) continue;
    const groups = [];
    const triggers = [];
    let icon = link.querySelector(ICON);
    let item = link.closest("li")?.parentElement?.closest("li");
    while (item && root.contains(item)) {
      const trigger = item.firstElementChild;
      if (
        trigger instanceof HTMLElement &&
        !(trigger instanceof HTMLUListElement)
      ) {
        triggers.unshift(trigger);
        const title = trigger.querySelector(".bx--side-nav__submenu-title");
        groups.unshift(textOf(title ?? trigger));
        icon ??= trigger.querySelector(ICON);
      }
      item = item.parentElement?.closest("li");
    }
    pages.push({
      link,
      text: textOf(link.querySelector(".bx--side-nav__link-text") ?? link),
      group: groups.join(" / "),
      triggers,
      icon,
      current: link.getAttribute("aria-current") === "page",
    });
  }
  return pages;
}

/** @type {typeof import("./side-nav-pages.js").watchPages} */
export function watchPages(node, options) {
  let { enabled, onChange } = options;
  let stop = noop;

  function start() {
    const observer = new MutationObserver(() => onChange());
    observer.observe(node, {
      attributeFilter: ["href", "aria-current"],
      characterData: true,
      childList: true,
      subtree: true,
    });
    stop = () => observer.disconnect();
  }

  if (enabled) start();
  return {
    update(next) {
      onChange = next.onChange;
      if (next.enabled === enabled) return;
      enabled = next.enabled;
      stop();
      if (enabled) start();
    },
    destroy: () => stop(),
  };
}

/**
 * Whether a click opens the link here, and not in a new tab or as a download.
 * @param {MouseEvent} event
 */
export function isPlainClick(event) {
  return !(
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey
  );
}
