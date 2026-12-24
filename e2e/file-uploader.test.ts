import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

// The only files it reads are the ones it writes to drop.
// @reads e2e/fixtures/file-uploader-drop-container.html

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

test("cuts long names before their version and type", async ({ page }) => {
  await page.setViewportSize({ width: 384, height: 600 });
  await page.goto("/file-uploader-item.html?names");
  for (const [testId, end] of [
    ["signed", "signed.pdf"],
    ["draft", "draft-3.pdf"],
    ["small", "signed.pdf"],
    ["download", "signed.pdf"],
  ]) {
    const name = page.getByTestId(testId).locator(".bx--file-filename");
    await expect(name).toHaveAttribute("data-ccs-cut", "");
    const full = `service-agreement-2027-rheinwerk-logistik-gmbh-${end}`;
    await expect(name).toHaveAttribute("title", full);
    await expect(name).toHaveText(full);
    // The text after the dots, inside the box.
    const { after, inside } = await name.evaluate((node) => {
      const text = node.querySelector(".bx--text-truncate__dots")?.nextSibling;
      if (!text) throw new Error("no text after the dots");
      const range = document.createRange();
      range.selectNodeContents(text);
      const box = node.getBoundingClientRect();
      return {
        after: text.textContent,
        inside: range.getBoundingClientRect().right <= box.right + 0.5,
      };
    });
    expect(after).toContain(end);
    expect(inside, testId).toBe(true);
  }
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
  await parity(page).toHold("overflow");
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

// An event made in the page has no folder entries, so this drops from disk.
test("adds the files of a dropped folder with their path", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "drops from disk over CDP");
  const dir = await mkdtemp(join(tmpdir(), "ccs-drop-"));
  try {
    // Chrome lists a folder 100 entries at a time.
    const scans = Array.from({ length: 120 }, (_, i) => `scan-${i}.pdf`);
    await mkdir(join(dir, "Contracts/2026"), { recursive: true });
    await Promise.all(
      [
        ...scans.map((name) => `Contracts/${name}`),
        "Contracts/notes.txt",
        "Contracts/2026/lease.pdf",
        "invoice.pdf",
      ].map((path) => writeFile(join(dir, path), "content")),
    );

    await page.goto("/file-uploader-drop-container.html?folders");
    const box = await page.getByRole("button").boundingBox();
    if (!box) throw new Error("drop target has no box");
    const cdp = await page.context().newCDPSession(page);
    for (const type of ["dragEnter", "dragOver", "drop"] as const) {
      await cdp.send("Input.dispatchDragEvent", {
        type,
        x: box.x + 40,
        y: box.y + 40,
        data: {
          items: [],
          files: [join(dir, "Contracts"), join(dir, "invoice.pdf")],
          dragOperationsMask: 1,
        },
      });
    }

    const files = page.getByTestId("files").locator("li");
    await expect(files).toHaveCount(122);
    expect((await files.allTextContents()).sort()).toEqual(
      [
        ...scans.map((name) => `Contracts/${name}`),
        "Contracts/2026/lease.pdf",
        "invoice.pdf",
      ].sort(),
    );
    await expect(page.getByTestId("rejected")).toHaveText(
      "Contracts/notes.txt: type",
    );
  } finally {
    await rm(dir, { recursive: true });
  }
});
