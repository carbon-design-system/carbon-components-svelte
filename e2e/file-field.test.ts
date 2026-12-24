import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("FileField", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/file-field.html");
  });

  test("has no detectable accessibility violations", async ({ page }) => {
    await expect(
      page.getByText("The connection was lost.").first(),
    ).toBeVisible();
    await parity(page).toHold("axe", { include: "#app" });
  });

  test("has the height of a text input, empty and with a file", async ({
    page,
  }) => {
    const height = (name: string) =>
      page
        .getByRole("button", { name })
        .evaluate(
          (element) =>
            element.closest(".bx--file-field")?.getBoundingClientRect().height,
        );

    expect(await height("Certificate Choose a file")).toBe(40);
    expect(await height("With a file certificate-2027.pem")).toBe(40);
    expect(await height("Extra small certificate-2027.pem")).toBe(24);
    expect(await height("Large certificate-2027.pem")).toBe(48);
  });

  test("submits the files that it shows", async ({ page }) => {
    const submitted = () =>
      page.getByTestId("form").evaluate((form) => {
        const files = new FormData(form as HTMLFormElement).getAll(
          "certificate",
        );
        return files.map((file) => (file as File).name).join();
      });
    const field = page.locator("#certificate");

    await page.getByRole("button", { name: "Send" }).click();
    await expect(field).toBeFocused();
    await expect(page.getByRole("alert").first()).toHaveText("Choose a file");

    await page
      .locator("input[name=certificate]")
      .setInputFiles({ name: "a.pem", mimeType: "", buffer: Buffer.from("a") });
    await expect(field).toHaveAccessibleName("Certificate a.pem");
    expect(await submitted()).toBe("a.pem");

    await page.getByRole("button", { name: "Remove a.pem" }).click();
    await expect(field).toBeFocused();
    expect(await submitted()).toBe("");
  });

  test("starts a file name at the start of the field, right to left", async ({
    page,
  }) => {
    await page.evaluate(() => {
      document.documentElement.dir = "rtl";
    });
    const gap = await page
      .getByRole("listitem")
      .first()
      .evaluate((item) => {
        const name = item.querySelector(".bx--file-field__name");
        const range = document.createRange();
        range.selectNodeContents(name as Element);
        return (
          item.getBoundingClientRect().right -
          range.getBoundingClientRect().right
        );
      });
    expect(Math.round(gap)).toBe(16);
  });
});
