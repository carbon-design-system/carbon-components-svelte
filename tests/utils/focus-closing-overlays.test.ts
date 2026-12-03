// @reads src/**/*.svelte src/**/*.js
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Glob } from "bun";
import { CLOSING_OVERLAY } from "../../src/utils/focus.js";

// An overlay that saves focus and returns it on close can close together
// with another overlay over it (a confirm prompt, or a Tearsheet, that
// closes both). The one closing on top holds focus while it fades out, so
// focus inside it must count as free, or the overlay under it skips its
// restore and focus drops to <body>. Each overlay says how it lets go of
// focus as it closes; a new one fails here until it does.
type Release =
  | { readonly kind: "selector"; readonly selector: string }
  | { readonly kind: "self"; readonly reason: string }
  | { readonly kind: "exempt"; readonly reason: string };

const OVERLAYS: Readonly<Record<string, Release>> = {
  "src/Modal/Modal.svelte": {
    kind: "selector",
    selector: ".bx--modal:not(.is-visible)",
  },
  "src/ComposedModal/ComposedModal.svelte": {
    kind: "selector",
    selector: ".bx--modal:not(.is-visible)",
  },
  "src/Tearsheet/Tearsheet.svelte": {
    kind: "selector",
    selector: ".bx--tearsheet:not(.is-visible)",
  },
  "src/SidePanel/SidePanel.svelte": {
    kind: "self",
    reason: "a closing panel is inert, which drops its focus to <body>",
  },
  "src/Loading/overlay-focus.js": {
    kind: "self",
    reason: "a leaving overlay is made inert, which drops its focus",
  },
  "src/InterstitialScreen/InterstitialScreen.svelte": {
    kind: "self",
    reason: "it unmounts as soon as it closes",
  },
  "src/Dialog/Dialog.svelte": {
    kind: "exempt",
    reason:
      "a modal <dialog> keeps the rest of the page inert until close(), so the overlay under it can't take focus back while it fades",
  },
  "src/utils/dismissible-notification.js": {
    kind: "exempt",
    reason: "a notification never closes another overlay",
  },
};

const ROOT = join(import.meta.dir, "../..");
const RESTORES = /restoreFocus\(\)|createDialogLifecycle\(/;
const HELPERS = new Set([
  "src/utils/focus.js",
  "src/utils/dialog-lifecycle.js",
]);

function overlaysInSource(): string[] {
  const found: string[] = [];
  for (const file of new Glob("src/**/*.{svelte,js}").scanSync(ROOT)) {
    if (HELPERS.has(file)) continue;
    if (RESTORES.test(readFileSync(join(ROOT, file), "utf8"))) found.push(file);
  }
  return found.sort();
}

test("every overlay that returns focus says how it lets go of focus while it closes", () => {
  expect(overlaysInSource()).toEqual(Object.keys(OVERLAYS).sort());
});

test("the closing-overlay selector matches every overlay that holds focus while it fades", () => {
  const listed = CLOSING_OVERLAY.split(",").map((part) => part.trim());
  for (const [file, release] of Object.entries(OVERLAYS)) {
    if (release.kind !== "selector") continue;
    expect({ file, covered: listed.includes(release.selector) }).toEqual({
      file,
      covered: true,
    });
  }
});
