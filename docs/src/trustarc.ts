/**
 * Fits TrustArc's consent banner to the site. `ibm-scripts.ts` loads this
 * just before IBM's analytics, which load TrustArc, so its styles aren't
 * in the page's own bundle: dev never loads TrustArc, and production
 * loads it only once the page is idle.
 */

import preferencesCss from "./trustarc-preferences.css" with { type: "text" };
import bannerCss from "./trustarc.css" with { type: "text" };

/**
 * TrustArc adds its own IBM Plex Sans `@font-face` rules. They win over the
 * page's, so all text goes blank while they download. Delete them before
 * the browser renders them.
 */
function deleteTrustArcFonts(style: HTMLStyleElement) {
  const sheet = style.sheet;
  if (!sheet) return;
  for (let i = sheet.cssRules.length - 1; i >= 0; i--) {
    const rule = sheet.cssRules[i];
    if (rule instanceof CSSFontFaceRule && isFromTrustArc(rule)) {
      sheet.deleteRule(i);
    }
  }
}

function isFromTrustArc(rule: CSSFontFaceRule) {
  const src = rule.style.getPropertyValue("src");
  for (const [, url] of src.matchAll(/url\("?([^")]+)/g)) {
    if (new URL(url, location.href).hostname === "consent.trustarc.com") {
      return true;
    }
  }
  return false;
}

/**
 * TrustArc's close control is an `<img role="button">` that a keyboard
 * can't reach. Give it a tab stop, and Enter and Space, as a button has.
 */
function makeCloseFocusable(root: Element) {
  const close = root.querySelector<HTMLElement>("#truste-consent-close");
  if (!close || close.tabIndex === 0) return;
  close.tabIndex = 0;
  close.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    close.click();
  });
}

/**
 * Collapses the banner's copy to a few lines behind "View more", as
 * `Truncate` does, and marks which ends of the expanded copy have more to
 * scroll to, for fades like `ScrollGradient`'s (`trustarc.css`). The
 * stylesheet only collapses it on wider screens.
 */
function collapseBannerCopy(root: Element) {
  const copy = root.querySelector<HTMLElement>(".truste-banner-description");
  if (!copy || copy.dataset.collapsible) return;
  copy.dataset.collapsible = "";
  copy.id ||= "truste-banner-description";

  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "bx--text-truncate__toggle tc-copy-toggle";
  toggle.setAttribute("aria-controls", copy.id);

  const markEnds = () => {
    copy.toggleAttribute("data-more-above", copy.scrollTop > 1);
    copy.toggleAttribute(
      "data-more-below",
      copy.scrollTop + copy.clientHeight < copy.scrollHeight - 1,
    );
  };
  const setExpanded = (expanded: boolean) => {
    copy.toggleAttribute("data-expanded", expanded);
    toggle.setAttribute("aria-expanded", String(expanded));
    toggle.textContent = expanded ? "View less" : "View more";
    copy.scrollTop = 0;
    markEnds();
  };
  toggle.addEventListener("click", () =>
    setExpanded(!copy.hasAttribute("data-expanded")),
  );
  copy.addEventListener("scroll", markEnds, { passive: true });
  copy.after(toggle);
  setExpanded(false);
}

let preferencesSheet: CSSStyleSheet | undefined;

const READY_LATEST_MS = 2000;

/** The parts TrustArc fills in last, each with its text. */
const COMPLETE_TEXT = [
  ".title h1",
  "button.accordion",
  ".declineAllButtonLower",
  ".submitPreferencesButtonLower",
  "#privacyPolicyAnchor",
];

function isComplete(shadow: ShadowRoot) {
  // TrustArc shows its close button last.
  const close = shadow.querySelector("#trustarc-internal-close-button");
  return (
    close !== null &&
    getComputedStyle(close).visibility !== "hidden" &&
    COMPLETE_TEXT.every((selector) =>
      shadow.querySelector(selector)?.textContent?.trim(),
    )
  );
}

/**
 * Adopts `trustarc-preferences.css` into the preference center's shadow
 * root, which page styles can't reach. TrustArc may attach the root after
 * it adds the element, so this waits a few frames for it.
 */
function themePreferences(root: Element) {
  const frame = root.matches("[id^='pop-frame']")
    ? root
    : root.querySelector("[id^='pop-frame']");
  if (!frame) return;
  let frames = 0;
  const adopt = () => {
    const shadow = frame.shadowRoot;
    if (!shadow) {
      if (++frames < 60) requestAnimationFrame(adopt);
      return;
    }
    if (!preferencesSheet) {
      preferencesSheet = new CSSStyleSheet();
      preferencesSheet.replaceSync(preferencesCss);
    }
    if (!shadow.adoptedStyleSheets.includes(preferencesSheet)) {
      shadow.adoptedStyleSheets = [
        ...shadow.adoptedStyleSheets,
        preferencesSheet,
      ];
    }
  };
  adopt();

  // Shown once every part has its text, so TrustArc's half-built steps
  // don't flash, or after 2 s if it never completes.
  const reveal = () => {
    clearTimeout(latest);
    complete.disconnect();
    frame.setAttribute("data-ready", "");
  };
  const complete = new MutationObserver(() => {
    if (frame.shadowRoot && isComplete(frame.shadowRoot)) reveal();
  });
  const latest = setTimeout(reveal, READY_LATEST_MS);
  const watchCompletion = () => {
    if (!frame.shadowRoot) return requestAnimationFrame(watchCompletion);
    if (isComplete(frame.shadowRoot)) return reveal();
    complete.observe(frame.shadowRoot, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
    });
  };
  watchCompletion();

  // A click outside or Escape closes it, as on Carbon's modal: through
  // its own close button, so TrustArc records it as dismissed. The overlay
  // goes with the dialog, and its listener with it.
  const close = () =>
    frame.shadowRoot
      ?.querySelector<HTMLElement>("#trustarc-internal-close-button")
      ?.click();
  document.querySelector(".truste_overlay")?.addEventListener("click", close);
  const onKeydown = (event: KeyboardEvent) => {
    if (!frame.isConnected) {
      document.removeEventListener("keydown", onKeydown);
    } else if (event.key === "Escape") {
      close();
    }
  };
  document.addEventListener("keydown", onKeydown);
}

/**
 * TrustArc shows the IBM domains list while the URL targets it
 * (`:target`), through its "here" link, and hides it through a link to
 * `#`. The site's router takes that link as a page change, so the list
 * never closed, and the browser would scroll to the top for it. These
 * links set `data-open` instead (`trustarc.css`). Escape and a click
 * outside close it too, as on Carbon's modal, and focus moves into it and
 * back to the link that opened it.
 */
function wireDomainList() {
  const list = document.getElementById("truste_domain_list");
  const close = list?.querySelector<HTMLElement>(".close");
  if (!list || !close) return;
  let opener: HTMLElement | null = null;
  const hide = () => {
    if (!list.hasAttribute("data-open")) return;
    list.removeAttribute("data-open");
    opener?.focus();
    opener = null;
  };
  if (!list.hasAttribute("data-wired")) {
    list.setAttribute("data-wired", "");
    close.addEventListener("click", (event) => {
      event.preventDefault();
      hide();
    });
    list
      .querySelector("#trustarc-banner-overlay")
      ?.addEventListener("click", hide);
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") hide();
    });
  }
  for (const link of document.querySelectorAll<HTMLAnchorElement>(
    "a[href='#truste_domain_list']:not([data-wired])",
  )) {
    link.setAttribute("data-wired", "");
    link.addEventListener("click", (event) => {
      event.preventDefault();
      opener = link;
      list.setAttribute("data-open", "");
      close.focus();
    });
  }
}

function onAdded(node: Node) {
  if (node instanceof HTMLStyleElement) {
    deleteTrustArcFonts(node);
  } else if (node instanceof Element) {
    for (const style of node.getElementsByTagName("style")) {
      deleteTrustArcFonts(style);
    }
    makeCloseFocusable(node);
    collapseBannerCopy(node);
    themePreferences(node);
    wireDomainList();
  }
}

/**
 * Adopts `trustarc.css`, then watches for TrustArc's nodes. It adds them
 * as children of `<body>`, and fills the banner in a moment later, so
 * this watches those two lists only, not every change the pages make.
 */
export function watchTrustArc() {
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(bannerCss);
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];

  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        onAdded(node);
        if (node instanceof Element && node.id === "consent_blackbar") {
          observer.observe(node, { childList: true });
        }
      }
    }
  });
  observer.observe(document.body, { childList: true });
}
