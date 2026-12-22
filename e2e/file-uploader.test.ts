import { expect, test } from "./helpers/host";
import { expectNoPageOverflow } from "./helpers/layout";

test.describe("FileUploader", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/file-uploader.html");
  });

  test("renders file uploader", async ({ page }) => {
    const uploader = page.getByTestId("file-uploader");
    await expect(uploader).toBeVisible();
    await expect(
      uploader.locator("button").filter({ hasText: "Add file" }),
    ).toBeVisible();
  });

  test("can select a file", async ({ page }) => {
    const fileChooserPromise = page.waitForEvent("filechooser");
    await page
      .getByTestId("file-uploader")
      .locator("button")
      .filter({ hasText: "Add file" })
      .click();
    const fileChooser = await fileChooserPromise;
    await fileChooser.setFiles({
      name: "test.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("Hello, World!"),
    });
    await expect(page.getByText("test.txt")).toBeVisible();
  });

  test("can remove selected file", async ({ page }) => {
    const fileChooserPromise = page.waitForEvent("filechooser");
    await page
      .getByTestId("file-uploader")
      .locator("button")
      .filter({ hasText: "Add file" })
      .click();
    const fileChooser = await fileChooserPromise;
    await fileChooser.setFiles({
      name: "remove-me.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("content"),
    });
    await expect(page.getByText("remove-me.txt")).toBeVisible();
    await page.getByRole("button", { name: "Remove file" }).click();
    await expect(page.getByText("remove-me.txt")).not.toBeVisible();
  });

  test("keeps the selected files in the input after a dismissed picker", async ({
    page,
  }) => {
    const addFile = page
      .getByTestId("file-uploader")
      .locator("button")
      .filter({ hasText: "Add file" });
    const input = page
      .getByTestId("file-uploader")
      .locator('input[type="file"]');

    const firstChooser = page.waitForEvent("filechooser");
    await addFile.click();
    await (
      await firstChooser
    ).setFiles({
      name: "kept.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("content"),
    });
    await expect(page.getByText("kept.txt")).toBeVisible();

    // Open the picker again and dismiss it without choosing.
    const secondChooser = page.waitForEvent("filechooser");
    await addFile.click();
    await secondChooser;
    await input.dispatchEvent("cancel");

    await expect
      .poll(() => input.evaluate((el: HTMLInputElement) => el.files?.length))
      .toBe(1);
  });
});

test.describe("FileUploader (advanced)", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/file-uploader-advanced.html");
  });

  test("dispatches rejected when file exceeds maxFileSize", async ({
    page,
  }) => {
    const fileChooserPromise = page.waitForEvent("filechooser");
    await page
      .getByTestId("uploader-max")
      .locator("button")
      .filter({ hasText: "Add file" })
      .click();
    const fileChooser = await fileChooserPromise;
    await fileChooser.setFiles({
      name: "too-big.bin",
      mimeType: "application/octet-stream",
      buffer: Buffer.alloc(120),
    });

    await expect(page.getByTestId("rejected-max-len")).toHaveText("1");
    await expect(page.getByTestId("rejected-max-reason")).toHaveText("size");
    await expect(page.getByText("too-big.bin")).not.toBeVisible();
  });

  test("prepends new files when orderFiles is prepend", async ({ page }) => {
    const uploader = page.getByTestId("uploader-prepend");

    const chooser1 = page.waitForEvent("filechooser");
    await uploader.locator("button").filter({ hasText: "Add files" }).click();
    await (
      await chooser1
    ).setFiles({
      name: "first.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("a"),
    });
    await expect(page.getByText("first.txt")).toBeVisible();

    const chooser2 = page.waitForEvent("filechooser");
    await uploader.locator("button").filter({ hasText: "Add files" }).click();
    await (
      await chooser2
    ).setFiles({
      name: "second.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("b"),
    });
    await expect(page.getByText("second.txt")).toBeVisible();

    const names = await uploader
      .locator(".bx--file-filename")
      .allTextContents();
    expect(names.map((s) => s.trim())).toEqual(["second.txt", "first.txt"]);
  });

  test("uses function iconDescription for remove control label", async ({
    page,
  }) => {
    const fileChooserPromise = page.waitForEvent("filechooser");
    await page
      .getByTestId("uploader-icon-fn")
      .locator("button")
      .filter({ hasText: "Add file" })
      .click();
    const fileChooser = await fileChooserPromise;
    await fileChooser.setFiles({
      name: "labeled.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("x"),
    });

    await expect(
      page.getByRole("button", { name: "Custom remove labeled.txt" }),
    ).toBeVisible();
  });

  test("stacks the file size under a truncated name", async ({ page }) => {
    const uploader = page.getByTestId("uploader-file-size");
    const chooser = page.waitForEvent("filechooser");
    await uploader.locator("button").filter({ hasText: "Add file" }).click();
    await (
      await chooser
    ).setFiles({
      name: `${"very-long-file-name-".repeat(6)}.txt`,
      mimeType: "text/plain",
      buffer: Buffer.alloc(1500),
    });

    const name = uploader.locator(".bx--file-filename");
    const size = uploader.locator(".bx--file-size");
    await expect(size).toHaveText("1.5 kB");

    const truncated = await name.evaluate(
      (el) => el.scrollWidth > el.clientWidth,
    );
    expect(truncated).toBe(true);

    const nameBox = await name.boundingBox();
    const sizeBox = await size.boundingBox();
    expect(sizeBox?.y).toBeGreaterThanOrEqual(
      (nameBox?.y ?? 0) + (nameBox?.height ?? 0),
    );
    expect(sizeBox?.x).toBe(nameBox?.x);
  });
});

test("a drop container does not widen a 320 px page", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto("/file-uploader-drop-container.html");
  // Below other content: at the very top, the hidden input's -1px
  // margin lifts it out of the scroll area.
  await page.evaluate(() => {
    const above = document.createElement("p");
    above.textContent = "Attachments";
    document.body.prepend(above);
  });
  await expect(page.locator(".bx--file-input")).toBeAttached();
  await expectNoPageOverflow(page);
});

test("file rows fill the container, whatever the names are", async ({
  page,
}) => {
  await page.goto("/file-uploader-advanced.html");
  const rows = page
    .getByTestId("section-width")
    .locator(".bx--file__selected-file");
  await expect(rows).toHaveCount(2);
  const widths = await rows.evaluateAll((els) =>
    els.map((el) => el.getBoundingClientRect().width),
  );
  expect(widths).toEqual([312, 312]);
});
