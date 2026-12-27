import type { Page } from "statius/test";

/** The `rgb()` the page computes for a system color or a `var()` token. */
export const cssColor = (page: Page, value: string) =>
  page.evaluate((value) => {
    const probe = document.createElement("div");
    probe.style.backgroundColor = value;
    document.body.append(probe);
    const color = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return color;
  }, value);
