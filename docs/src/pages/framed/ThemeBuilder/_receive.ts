import type { CarbonTheme } from "carbon-components-svelte/src/Theme/Theme.svelte";
import type { ThemeTokens } from "carbon-components-svelte/src/Theme/create-theme.js";
import { addFonts } from "../../../theme-looks";

type PreviewTheme = { theme: CarbonTheme; tokens: ThemeTokens };

/** Calls `set` with each change that the theme builder sends. */
export function receiveTheme(set: (preview: PreviewTheme) => void) {
  function receive({ origin, source, data }: MessageEvent) {
    if (origin !== location.origin || source !== parent) return;
    if (data?.type !== "theme-preview") return;
    set(data);
  }
  addFonts();
  addEventListener("message", receive);
  parent.postMessage({ type: "theme-preview-ready" }, location.origin);
  return () => removeEventListener("message", receive);
}
