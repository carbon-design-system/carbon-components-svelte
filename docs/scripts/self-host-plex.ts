/**
 * Serves IBM Plex from the site, not from IBM's CDN.
 *
 * The library's theme sheets load Plex from `1.www.s81c.com`, which lets
 * browsers cache it for about 3 days. This rewrites each Plex URL in the
 * sheets to the same file in `public/assets/plex-1.1.0/`: the files the
 * sheets name, from `@ibm/plex-sans`, `@ibm/plex-mono` and
 * `@ibm/plex-serif` 1.1.0, which have the same bytes as the CDN. Every
 * family is served: the page's CSP loads fonts only from the site.
 *
 * The `@font-face` rules keep the family names "IBM Plex Sans" and "IBM
 * Plex Mono", so IBM's footer and TrustArc's cookie banner, which set
 * those names, use the same files.
 *
 * The sheets point at `PLEX_URL` (`carbon-sheets.ts`), where `public/`
 * puts the files in the build and the dev server alike. The path is
 * versioned since the files aren't content-hashed.
 */
import fs from "node:fs";
import path from "node:path";
import type { BunPlugin } from "bun";

export const PLEX_URL = "/assets/plex-1.1.0";

type PlexFamily = "sans" | "mono" | "serif";

const CDN_RE =
  /https:\/\/1\.www\.s81c\.com\/common\/carbon\/plex\/fonts\/IBM-Plex-(Sans|Mono|Serif)\/fonts\//g;
/** The page's `<link rel="preload">`s for the fonts most text uses. */
const PRELOAD_RE = /href="\.\/public\/assets\/plex-1\.1\.0\/(sans|mono)\//g;
const PLEX_REF =
  /\/assets\/plex-1\.1\.0\/(sans|mono|serif)\/(fonts\/[^)"'\s]+)/g;

export function rewritePlexUrls(
  css: string,
  to: (family: PlexFamily) => string,
): string {
  return css.replace(CDN_RE, (_, family: string) =>
    to(family.toLowerCase() as PlexFamily),
  );
}

/**
 * Leaves the page's Plex preloads for `checkPlexFonts`: Bun would resolve
 * each to a hashed copy of its own, which the sheets don't name. The dev
 * server has none.
 */
export const selfHostPlex: BunPlugin = {
  name: "self-host-plex",
  setup(build) {
    build.onLoad({ filter: /[\\/]docs[\\/]index\.html$/ }, (args) => ({
      contents: fs
        .readFileSync(args.path, "utf8")
        .replace(PRELOAD_RE, `data-plex-href="${PLEX_URL}/$1/`),
      loader: "html",
    }));
  },
};

/**
 * Restores the preloads' `href` in the built page, and checks that
 * `public/` has each Plex file the page and its sheets name.
 */
export function checkPlexFonts(outdir: string, files: string[]): number {
  const fonts = new Set<string>();
  for (const file of files) {
    if (!/\.(css|html)$/.test(file)) continue;
    let text = fs.readFileSync(file, "utf8");
    if (file.endsWith(".html")) {
      text = text.replaceAll("data-plex-href=", "href=");
      fs.writeFileSync(file, text);
    }
    for (const [, family, rest] of text.matchAll(PLEX_REF)) {
      fonts.add(`${family}/${rest}`);
    }
  }
  const missing = [...fonts].filter(
    (font) => !fs.existsSync(path.join(outdir, PLEX_URL, font)),
  );
  if (missing.length > 0) {
    throw new Error(
      `public${PLEX_URL} has no ${missing.join(", ")}: copy each from its @ibm/plex-* 1.1.0 package`,
    );
  }
  return fonts.size;
}
