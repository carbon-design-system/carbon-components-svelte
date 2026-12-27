import type { CarbonTheme } from "carbon-components-svelte/src/Theme/Theme.svelte";
import { themes } from "carbon-components-svelte/src/Theme/Theme.svelte";
import { writable } from "svelte/store";

export const DOC_THEMES = Object.keys(themes) as CarbonTheme[];

// Storage throws when the browser blocks it.
function readStored(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function save(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {}
}

const storedTheme = readStored("theme") as CarbonTheme;

export const theme = writable<CarbonTheme>(
  DOC_THEMES.includes(storedTheme) ? storedTheme : "white",
);

export const PACKAGE_MANAGERS = ["npm", "pnpm", "yarn", "bun"] as const;
export type PackageManager = (typeof PACKAGE_MANAGERS)[number];

export const PACKAGE_MANAGER_TAB_LABELS: Record<PackageManager, string> = {
  npm: "npm",
  pnpm: "pnpm",
  yarn: "Yarn",
  bun: "Bun",
};

export const packageManagerIndex = writable<number>(
  Math.max(
    PACKAGE_MANAGERS.indexOf(readStored("packageManager") as PackageManager),
    0,
  ),
);

export const componentTocOpen = writable<boolean>(
  readStored("componentTocOpen") !== "false",
);

packageManagerIndex.subscribe((index) => {
  const manager = PACKAGE_MANAGERS[index];
  if (manager) save("packageManager", manager);
});

componentTocOpen.subscribe((open) => save("componentTocOpen", String(open)));
