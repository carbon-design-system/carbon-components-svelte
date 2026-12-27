import type { Page } from "statius/test";

export const setTheme = (page: Page, theme: string) =>
  page.evaluate(
    (name) => document.documentElement.setAttribute("theme", name),
    theme,
  );
