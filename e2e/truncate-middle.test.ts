import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

const FILE = "chargeback-dispute-evidence.pdf";
const MONTHS = ["september", "october", "november", "december"];

/** What shows, with "…" for the dots, and whether it stays in its box. */
const visible = (page: Page, testId: string) =>
  page.getByTestId(testId).evaluate((node) => {
    const box = node.getBoundingClientRect();
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_ALL);
    const range = document.createRange();
    let text = "";
    let inside = true;
    while (walker.nextNode()) {
      const current = walker.currentNode;
      if (current instanceof HTMLElement) {
        if (current.className === "bx--text-truncate__dots") text += "…";
        continue;
      }
      if (current.parentElement?.className === "bx--text-truncate__cut") {
        continue;
      }
      text += current.textContent;
      range.selectNodeContents(current);
      const { left, right, width } = range.getBoundingClientRect();
      if (width > 0 && (left < box.left - 0.5 || right > box.right + 0.5)) {
        inside = false;
      }
    }
    return { text: text.trim(), inside };
  });

for (const mode of ["ltr", "rtl"]) {
  test(`keeps the part that matters, inside the box (${mode})`, async ({
    page,
  }) => {
    await page.goto(`/truncate-middle.html?width=160&${mode}`);
    await expect(page.getByTestId("file")).toHaveAttribute("data-ccs-cut", "");

    for (const [testId, pattern] of [
      ["file", /^charg.*….*nce\.pdf$/],
      ["path", /^\/.*…\/settlement\.log$/],
      ["email", /^wilh.*…@ibm\.com$/],
      ["action", /^https.*…\/eu-de$/],
      ["fits", /^README\.md$/],
    ] as const) {
      const { text, inside } = await visible(page, testId);
      expect(text).toMatch(pattern);
      expect(inside, testId).toBe(true);
    }
    // An element in it keeps the cut at the end.
    await expect(page.getByTestId("markup")).not.toHaveAttribute(
      "data-ccs-cut",
    );
    await parity(page).toHold("axe", { include: "#app" });
  });
}

test("names that share a beginning stay different when narrow", async ({
  page,
}) => {
  await page.goto("/truncate-middle.html?width=96");
  await expect(page.getByTestId("file")).toHaveAttribute("data-ccs-cut", "");
  const names = [];
  for (const month of MONTHS) names.push((await visible(page, month)).text);
  expect(new Set(names).size).toBe(4);
});

test("copying gives the whole name, once", async ({ page }) => {
  await page.goto("/truncate-middle.html");
  const file = page.getByTestId("file");
  await expect(file).toHaveAttribute("data-ccs-cut", "");
  const copied = await file.evaluate((node) => {
    getSelection()?.selectAllChildren(node);
    return getSelection()?.toString().trim();
  });
  expect(copied).toBe(FILE);
});

test("the tooltip shows the whole name", async ({ page }) => {
  await page.goto("/truncate-middle.html");
  await expect(page.getByTestId("file")).toHaveAttribute("tabindex", "0");
  await page.getByTestId("file").focus();
  await expect(page.locator(".bx--tooltip-portal__content")).toHaveText(FILE);
});

// The page puts no letter spacing between joined letters.
test("a box as wide as its Arabic name shows all of it", async ({ page }) => {
  await page.goto("/truncate-middle.html");
  await expect(page.getByTestId("shrink")).toHaveAttribute("data-ccs-cut", "");
  await expect(page.getByTestId("shrink-arabic")).not.toHaveAttribute(
    "data-ccs-cut",
  );
});

test("follows a new width and a new name", async ({ page }) => {
  await page.goto("/truncate-middle.html");
  const shrink = page.getByTestId("shrink");
  const resize = (width: string) =>
    page.locator("main").evaluate((node, value) => {
      node.style.width = value;
    }, width);
  await expect(shrink).toHaveAttribute("data-ccs-cut", "");

  // Its box is as wide as its content, which must not shrink with the cut.
  await resize("30rem");
  await expect(shrink).not.toHaveAttribute("data-ccs-cut");
  expect((await visible(page, "shrink")).text).toBe(FILE);

  await resize("12rem");
  await expect(shrink).toHaveAttribute("data-ccs-cut", "");
  await page.getByRole("button", { name: "Rename" }).click();
  await expect(shrink).toHaveText("readme.md");
  await expect(shrink).not.toHaveAttribute("data-ccs-cut");
});

/** Resizes or restyles the page, and reads the errors it reports meanwhile. */
const errorsOf = (page: Page, change: "box" | "font") =>
  page.evaluate(async (change) => {
    const errors: string[] = [];
    const listen = (event: ErrorEvent) => errors.push(event.message);
    addEventListener("error", listen);
    const settle = () =>
      new Promise((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(resolve));
      });
    const box = document.querySelector<HTMLElement>("#app");
    const name = document.querySelector<HTMLElement>(".bx--file-filename");
    if (!box || !name) throw new Error("no name");
    if (change === "font") {
      // The event can come before the browser lays out the text again.
      name.style.fontFamily = "Georgia";
      name.style.letterSpacing = "1px";
      document.fonts.dispatchEvent(new Event("loadingdone"));
      await settle();
    } else {
      for (const width of ["7rem", "30rem", "6rem", "40rem"]) {
        box.style.width = width;
        // eslint-disable-next-line no-await-in-loop -- one after the other
        await settle();
      }
      // The tests after this one can share the page.
      box.style.width = "";
    }
    removeEventListener("error", listen);
    return errors;
  }, change);

for (const change of ["box", "font"] as const) {
  test(`a new ${change} causes no ResizeObserver loop error`, async ({
    page,
  }) => {
    // The cut and the whole name differ in width by a part of a pixel.
    await page.goto("/file-uploader-item.html");
    await page.evaluate(() => document.fonts.ready);
    const names = page.locator(".bx--file-filename");
    await expect(names.nth(0)).toHaveText("report.pdf");
    expect(await errorsOf(page, change)).toEqual([]);
    await expect(names.nth(0)).not.toHaveAttribute("data-ccs-cut");
  });
}
