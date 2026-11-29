/**
 * Fits TrustArc's consent banner to the site. `ibm-scripts.ts` loads this
 * just before IBM's analytics, which load TrustArc, so its styles aren't
 * in the page's own bundle: dev never loads TrustArc, and production
 * loads it only once the page is idle.
 */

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

function onAdded(node: Node) {
  if (node instanceof HTMLStyleElement) {
    deleteTrustArcFonts(node);
  } else if (node instanceof Element) {
    for (const style of node.getElementsByTagName("style")) {
      deleteTrustArcFonts(style);
    }
    makeCloseFocusable(node);
    collapseBannerCopy(node);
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
