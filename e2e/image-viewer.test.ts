import { expect, type Page, test } from "./helpers/host";
import { parity } from "./helpers/parity";

const zoomOf = (page: Page) => page.locator(".bx--image-viewer__zoom");

test.describe("ImageViewer", () => {
  test("has no accessibility violations", async ({ page }) => {
    await page.goto("/image-viewer.html");
    await page.getByRole("button", { name: "Show the amount" }).click();
    await expect(zoomOf(page)).toHaveText("300%");

    await parity(page).toHold("axe", { include: "#app" });
  });

  test("zooms and moves with the keys", async ({ page }) => {
    await page.goto("/image-viewer.html");
    const stage = page.getByRole("group", { name: "Check no. 0004127" });
    const image = page.getByRole("img", { name: "Check no. 0004127" });
    const left = async () => (await image.boundingBox())?.x ?? 0;
    await expect(page.locator(".bx--image-viewer__mark")).toHaveCount(2);

    await stage.focus();
    await page.keyboard.press("+");
    await page.keyboard.press("+");
    await expect(zoomOf(page)).toHaveText("200%");

    const before = await left();
    await page.keyboard.press("ArrowRight");
    await expect.poll(left).toBeLessThan(before);

    await page.keyboard.press("0");
    await expect(zoomOf(page)).toHaveText("100%");
  });

  test("goes to a mark that gets the focus or a press", async ({ page }) => {
    await page.goto("/image-viewer.html");
    const words = page.getByRole("button", { name: "Amount in words" });
    const sum = page.getByRole("button", { name: "Amount", exact: true });

    await sum.click();
    await expect(zoomOf(page)).toHaveText("308%");
    await expect(sum).toBeInViewport();

    await page.keyboard.press("Shift+Tab");
    await expect(words).toBeFocused();
    await expect(words).toBeInViewport();
  });

  test("has no marks on a second picture that fails to load", async ({
    page,
  }) => {
    await page.goto("/image-viewer.html");
    const marks = page.locator(".bx--image-viewer__mark");
    await expect(marks).toHaveCount(2);

    await page
      .getByRole("img", { name: "Check no. 0004127" })
      .evaluate((image: HTMLImageElement) => {
        image.src = "data:image/png;base64,";
      });
    await expect(marks).toHaveCount(0);
  });

  test("moves with a drag, and a drag that ends on a mark is no press", async ({
    page,
  }) => {
    await page.goto("/image-viewer.html");
    await page.getByRole("button", { name: "Show the amount" }).click();
    await expect(zoomOf(page)).toHaveText("300%");
    const sum = page.getByRole("button", { name: "Amount", exact: true });
    const box = await sum.boundingBox();
    if (!box) throw new Error("The mark has no box");
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;

    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 30, y);
    await page.mouse.move(x + 60, y);
    await page.mouse.up();

    await expect
      .poll(async () => Math.round((await sum.boundingBox())?.x ?? 0))
      .toBe(Math.round(box.x + 60));
    await expect(zoomOf(page)).toHaveText("300%");
  });

  test("moves and zooms with two fingers, and a press after it counts", async ({
    page,
  }) => {
    await page.goto("/image-viewer.html");
    await page.getByRole("button", { name: "Show the amount" }).click();
    await expect(zoomOf(page)).toHaveText("300%");
    const sum = page.getByRole("button", { name: "Amount", exact: true });
    const box = await sum.boundingBox();
    if (!box) throw new Error("The mark has no box");
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    const cdp = await page.context().newCDPSession(page);
    const touch = (type: string, points: number[][]) =>
      cdp.send("Input.dispatchTouchEvent", {
        type: type as "touchStart",
        touchPoints: points.map(([x = 0, y = 0], id) => ({ x, y, id })),
      });
    const left = async () => Math.round((await sum.boundingBox())?.x ?? 0);

    await touch("touchStart", [
      [x - 40, y],
      [x + 40, y],
    ]);
    for (const dx of [20, 40, 60]) {
      await touch("touchMove", [
        [x - 40 + dx, y],
        [x + 40 + dx, y],
      ]);
    }
    await touch("touchEnd", []);

    await expect(zoomOf(page)).toHaveText("300%");
    await expect.poll(left).toBeGreaterThan(box.x + 50);

    await sum.focus();
    await page.keyboard.press("Enter");
    await expect(zoomOf(page)).toHaveText("308%");
  });

  test("a press on a mark that is partly in view selects it", async ({
    page,
  }) => {
    await page.goto("/image-viewer.html");
    await page.getByRole("button", { name: "Show the amount" }).click();
    await expect(zoomOf(page)).toHaveText("300%");
    const stage = page.getByRole("group", { name: "Check no. 0004127" });
    const words = page.getByRole("button", { name: "Amount in words" });
    await stage.focus();
    await page.keyboard.press("Shift+ArrowLeft");
    const frame = await stage.boundingBox();
    const mark = await words.boundingBox();
    if (!frame || !mark) throw new Error("There is no box");
    const right = mark.x + mark.width;
    expect(mark.x).toBeLessThan(frame.x);
    expect(right).toBeGreaterThan(frame.x);

    // The move to the mark alone would show the same zoom.
    await words.evaluate((button) => {
      button.addEventListener("click", () => {
        button.dataset.pressed = "";
      });
    });

    await page.mouse.click(frame.x + 8, mark.y + mark.height / 2);

    await expect(words).toHaveAttribute("data-pressed", "");
    await expect(zoomOf(page)).toHaveText("167%");
  });

  test("a button that is disabled hands the focus to the picture", async ({
    page,
  }) => {
    await page.goto("/image-viewer.html");
    await expect(page.locator(".bx--image-viewer__mark")).toHaveCount(2);
    const zoomIn = page.getByRole("button", { name: "Zoom in" });
    await zoomIn.click();
    await expect(zoomOf(page)).not.toHaveText("100%");

    await page.getByRole("button", { name: "Zoom out" }).focus();
    await page.keyboard.press("Enter");

    await expect(zoomOf(page)).toHaveText("100%");
    await expect(
      page.getByRole("group", { name: "Check no. 0004127" }),
    ).toBeFocused();
  });

  test("zooms with Ctrl and the wheel only", async ({ page }) => {
    await page.goto("/image-viewer.html");
    await expect(page.locator(".bx--image-viewer__mark")).toHaveCount(2);
    const stage = page.getByRole("group", { name: "Check no. 0004127" });
    const wheel = (ctrlKey: boolean) =>
      stage.evaluate(
        (node, ctrlKey) =>
          node.dispatchEvent(
            new WheelEvent("wheel", {
              deltaY: -100,
              ctrlKey,
              bubbles: true,
              cancelable: true,
            }),
          ),
        ctrlKey,
      );

    // Not canceled, so the page scrolls.
    expect(await wheel(false)).toBe(true);
    await expect(zoomOf(page)).toHaveText("100%");
    expect(await wheel(true)).toBe(false);
    await expect(zoomOf(page)).toHaveText("128%");
  });

  test("viewers bound to one view move together", async ({ page }) => {
    await page.goto("/image-viewer.html?view=compare");
    const width = async (name: string) =>
      (await page.getByRole("img", { name }).boundingBox())?.width;
    const before = await width("Check no. 0004119");

    await page.getByRole("button", { name: "Zoom in" }).click();

    await expect
      .poll(async () => Math.round((await width("Check no. 0004119")) ?? 0))
      .toBe(Math.round((before ?? 0) * 1.5));
  });
});
