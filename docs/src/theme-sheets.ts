/**
 * Links the theme sheets the dev server serves outside its bundle, ahead
 * of the bundle's sheets, as the build does (`scripts/carbon-sheets.ts`).
 * Resolves once they've loaded, so the page renders styled.
 */
export function linkThemeSheets(): Promise<unknown> {
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = "/assets/carbon.css";
  const loaded = new Promise((resolve) => {
    link.onload = link.onerror = resolve;
  });
  document.head.insertBefore(
    link,
    document.head.querySelector('link[rel="stylesheet"]'),
  );
  return loaded;
}
