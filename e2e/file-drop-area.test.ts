import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

/** Drag a PDF and a PNG over the heading, as the browser reports it. */
function drag(page: Page, types: string[]) {
  return page.evaluate((types) => {
    const data = new DataTransfer();
    data.items.add(new File(["x"], "a.pdf", { type: "application/pdf" }));
    data.items.add(new File(["x"], "b.png", { type: "image/png" }));
    for (const type of types) {
      document.querySelector("h1")?.dispatchEvent(
        new DragEvent(type, {
          bubbles: true,
          cancelable: true,
          dataTransfer: data,
        }),
      );
    }
  }, types);
}

test.describe("FileUploaderDropContainer around content", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/file-drop-area.html?rejected");
    await expect(page.getByRole("alert")).toContainText("4 files not added");
    await parity(page).toHold("axe", { include: "#app" });
  });

  test("covers the window while files hang over it", async ({ page }) => {
    await page.goto("/file-drop-area.html");
    await drag(page, ["dragenter", "dragover"]);

    const overlay = page.locator(".bx--file-drop-overlay");
    await expect(overlay).toContainText("Add 2 files to Contracts");
    await expect(
      page.getByRole("status").filter({ hasText: "Add 2 files" }),
    ).toHaveText("Add 2 files to Contracts. 1 of them can't be added");
    const hit = await page.evaluate(() => {
      const box = document
        .querySelector(".bx--file-drop-overlay__text")
        ?.getBoundingClientRect();
      const element = box && document.elementFromPoint(box.x + 5, box.y + 5);
      return !!element?.closest(".bx--file-drop-overlay");
    });
    expect(hit).toBe(false);

    await drag(page, ["dragleave"]);
    await expect(overlay).toHaveCount(0);
  });

  test("adds what fits and names the rest", async ({ page }) => {
    await page.goto("/file-drop-area.html");
    await drag(page, ["drop"]);

    await expect(page.getByRole("cell", { name: "a.pdf" })).toBeVisible();
    await expect(page.getByRole("alert")).toContainText(
      "1 of 2 files not added",
    );
    const title = await page.getByText("1 of 2 files not added").boundingBox();
    const list = await page.getByRole("alert").getByRole("list").boundingBox();
    expect(list?.x).toBe(title?.x);
  });
});
