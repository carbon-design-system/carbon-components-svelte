import { mount } from "svelte";
import "./global.css";
import { DEV } from "virtual:site";
import { FRAMED_PREFIX, normalizePath } from "./routes";
import { reloadForNewBuild } from "./stale-build";
import { linkThemeSheets } from "./theme-sheets";

/**
 * A framed example skips the site's shell, router and search. The dev
 * server serves framed paths from `framed.html` instead, and resolves
 * `virtual:framed-start` to nothing, so this page doesn't compile them.
 */
async function start() {
  if (DEV) await linkThemeSheets();
  const path = normalizePath(window.location.pathname);
  if (path.startsWith(FRAMED_PREFIX)) {
    const { startFramed } = await import("virtual:framed-start").catch(
      reloadForNewBuild,
    );
    if (await startFramed(path)) return;
  }
  const { default: App } = await import("./App.svelte").catch(
    reloadForNewBuild,
  );
  mount(App, { target: document.body });
}

start();
