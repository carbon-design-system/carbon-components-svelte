import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("UploadList", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/upload-list.html");
    await expect(page.getByText("The connection broke off.")).toBeVisible();
    await parity(page).toHold("axe", { include: "#app" });
  });

  test("scrolls its files when docked, and stays in a small window", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 400 });
    await page.goto("/upload-list.html?dock");
    const list = page.getByRole("region", { name: "Uploads" });
    const box = await list.boundingBox();

    expect(box?.width).toBe(288);
    expect(box?.y).toBe(16);
    expect((box?.y ?? 0) + (box?.height ?? 0)).toBe(384);
    await expect(
      page.getByRole("heading", { name: "0 of 24 files uploaded" }),
    ).toBeInViewport();
    await page.getByText("and 16 more").scrollIntoViewIfNeeded();
    await expect(page.getByText("and 16 more")).toBeInViewport();
  });

  test("moves the focus to a button that does the same", async ({ page }) => {
    await page.goto("/upload-list.html");
    const remove = (name: string) =>
      page.getByRole("button", { name: `Remove ${name}` });

    await remove("insurance-certificate.pdf").click();
    await expect(remove("invoice-0934.pdf")).toBeFocused();
  });

  test("moves the focus to the title when nothing else can be tried again", async ({
    page,
  }) => {
    await page.goto("/upload-list.html");
    await page.getByRole("button", { name: "Pause all" }).click();
    await page
      .getByRole("button", { name: "Try invoice-0934.pdf again" })
      .click();
    await expect(
      page.getByRole("heading", { name: "0 of 24 files uploaded" }),
    ).toBeFocused();
  });
});
