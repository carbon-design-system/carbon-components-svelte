import type { Rule } from "crassus";
import { contrastRatio } from "../../src/utils/color-contrast.js";
import { compileEntry, screenRules } from "./compile";

export const THEMES = ["white", "g10", "g80", "g90", "g100"] as const;

let tokens: ReturnType<typeof readThemeTokens> | undefined;

/** `--*` declarations per theme in all.css, each filled in from white. */
export function themeTokens() {
  tokens ??= readThemeTokens();
  return tokens;
}

async function readThemeTokens() {
  const rules = screenRules(await compileEntry("all.scss"));
  const block = (selector: string) =>
    Object.fromEntries(
      rules
        .filter((r) => r.selector === selector && r.context === "")
        .flatMap((r) => [...r.decls])
        .filter(([prop]) => prop.startsWith("--")),
    );
  const white = block(":root");
  return {
    rules,
    themes: Object.fromEntries(
      THEMES.map((theme) => [
        theme,
        theme === "white"
          ? white
          : { ...white, ...block(`:root[theme=${theme}]`) },
      ]),
    ) as Record<(typeof THEMES)[number], Record<string, string>>,
  };
}

export const DARK = /prefers-color-scheme:\s*dark/;

/**
 * The custom properties and color-scheme the rules for `selectors` declare,
 * in source order. With `dark`, the rules in the dark media query apply too.
 */
export function declared(rules: Rule[], selectors: string[], dark = false) {
  const result = new Map<string, string>();
  for (const rule of rules) {
    if (!selectors.includes(rule.selector)) continue;
    if (rule.context !== "" && !(dark && DARK.test(rule.context))) continue;
    for (const [prop, value] of rule.decls) {
      if (prop.startsWith("--") || prop === "color-scheme") {
        result.set(prop, value);
      }
    }
  }
  return result;
}

/** What `<html theme="…">` declares: `:root`, then its theme block. */
export const page = (rules: Rule[], theme: string) =>
  declared(
    rules,
    theme === "white" ? [":root"] : [":root", `:root[theme=${theme}]`],
  );

/** WCAG contrast ratio of two hex colors. Throws for any other value. */
export function contrast(a: string, b: string) {
  const ratio = contrastRatio(a, b);
  if (ratio === null) throw new Error(`Not a hex color pair: ${a}, ${b}`);
  return ratio;
}
