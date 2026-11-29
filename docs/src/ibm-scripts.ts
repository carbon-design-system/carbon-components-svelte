/**
 * IBM's analytics, which also load TrustArc's consent banner and the
 * cookie preferences link in the footer (`IbmFooter.svelte`). Loaded with
 * the page, they held up its first render, so they wait for idle.
 */

const STATS_SCRIPT = "https://1.www.s81c.com/common/stats/ibm-common.js";

const LATEST_MS = 3000;

/** Safari has no `requestIdleCallback`. */
const FALLBACK_MS = 1000;

type IbmWindow = Window & {
  _ibmAnalytics?: unknown;
  digitalData?: unknown;
};

function addScripts() {
  // TrustArc's styles come first, so its banner never shows without them.
  // If they fail to load, the banner still shows, unstyled.
  import("./trustarc")
    .then(({ watchTrustArc }) => watchTrustArc())
    .catch(() => {})
    .finally(addAnalytics);
}

function addAnalytics() {
  // The analytics read these when they load.
  const win = window as IbmWindow;
  win._ibmAnalytics = {
    settings: {
      name: "CarbonSvelte",
      isSpa: true,
      tealiumProfileName: "ibm-web-app",
    },
    onLoad: [["ibmStats.pageview", []]],
  };
  win.digitalData = {
    page: {
      pageInfo: { ibm: { siteId: "IBM_CarbonSvelte" } },
      category: { primaryCategory: "PC100" },
    },
  };
  const stats = document.createElement("script");
  stats.src = STATS_SCRIPT;
  document.head.append(stats);
}

export function loadIbmScripts(): () => void {
  let cancel = () => {};
  const whenIdle = () => {
    if (typeof requestIdleCallback === "function") {
      const id = requestIdleCallback(addScripts, { timeout: LATEST_MS });
      cancel = () => cancelIdleCallback(id);
    } else {
      const id = setTimeout(addScripts, FALLBACK_MS);
      cancel = () => clearTimeout(id);
    }
  };
  if (document.readyState === "complete") {
    whenIdle();
  } else {
    window.addEventListener("load", whenIdle, { once: true });
    cancel = () => window.removeEventListener("load", whenIdle);
  }
  return () => cancel();
}
