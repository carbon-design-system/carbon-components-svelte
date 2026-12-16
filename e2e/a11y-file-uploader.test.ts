import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("FileUploader a11y", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/file-uploader.html");
    await expect(page.getByTestId("file-uploader")).toBeVisible();

    await parity(page).toHold("axe", { include: "#app" });
  });

  // Browsers expose a file input as a button, so the visually hidden input
  // would read as a second button with the same name in browse mode.
  test("exposes one add button", async ({ page }) => {
    await page.goto("/file-uploader.html");

    await expect(page.getByRole("button", { name: "Add file" })).toHaveCount(1);
  });
});

test.describe("FileUploaderItem a11y", () => {
  test("announces an invalid item's error and describes the remove button with it", async ({
    page,
  }) => {
    await page.goto("/file-uploader-item.html");
    await expect(page.getByRole("alert")).toHaveCount(0);

    await page.getByRole("button", { name: "Reject file" }).click();

    await expect(page.getByRole("alert")).toHaveText(
      /File size exceeds limit\s*500 KB max file size/,
    );
    await expect(
      page.getByRole("button", { name: "Remove file report.pdf" }),
    ).toHaveAccessibleDescription(
      /File size exceeds limit\s*500 KB max file size/,
    );

    await parity(page).toHold("axe", { include: "#app" });
  });
});

test.describe("FileUploaderDropContainer a11y", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/file-uploader-drop-container.html");
    await expect(page.getByRole("button")).toBeVisible();

    await parity(page).toHold("axe", { include: "#app" });
  });

  test("exposes one drop target", async ({ page }) => {
    await page.goto("/file-uploader-drop-container.html");

    await expect(
      page.getByRole("button", { name: "Drop files here or click to upload" }),
    ).toHaveCount(1);
  });
});
