import { expect, test } from "./helpers/host";

test.describe("--ccs-button-* tokens", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/button-tokens.html");
  });

  test("center the icon and the label with the same space around them", async ({
    page,
  }) => {
    const rooms = await page
      .locator(
        "[data-testid=kinds] .bx--btn, [data-testid=sizes] .bx--btn, [data-testid=sets] .bx--btn",
      )
      .evaluateAll((buttons) =>
        buttons.map((button) => {
          const range = document.createRange();
          const text = [...button.childNodes].find(
            (node) =>
              node.nodeType === Node.TEXT_NODE && node.textContent?.trim(),
          ) as Text;
          range.selectNodeContents(text);
          const label = range.getBoundingClientRect();
          const icon = button.querySelector("svg")?.getBoundingClientRect();
          const box = button.getBoundingClientRect();
          return {
            name: button.textContent?.trim(),
            gap: icon ? Math.round(label.left - icon.right) : 8,
            uneven: Math.abs(
              (icon ?? label).left - box.left - (box.right - label.right),
            ),
            below: icon
              ? Math.abs(icon.top + icon.bottom - label.top - label.bottom) / 2
              : 0,
          };
        }),
      );

    expect(rooms).toHaveLength(31);
    for (const { name, gap, uneven, below } of rooms) {
      expect({ name, gap }).toEqual({ name, gap: 8 });
      expect(uneven).toBeLessThan(1.1);
      expect(below).toBeLessThan(1.6);
    }
  });

  test("keep a menu's chevron and a second line where they are", async ({
    page,
  }) => {
    const order = (name: string) =>
      page.getByRole("button", { name, exact: true }).evaluate((button) => {
        const icon = button.querySelector("svg") as SVGElement;
        return getComputedStyle(icon).order;
      });

    expect(await order("Actions")).toBe("0");
    expect(await order("Send To 14 people")).toBe("0");
    expect(await order("Send primary")).toBe("-1");
  });

  test("give each button of a set its corners and no line when apart", async ({
    page,
  }) => {
    const cancel = page.getByRole("button", { name: "Cancel" }).first();
    const send = page.locator("[data-testid=sets] .bx--btn--primary").first();
    await expect(cancel).toHaveCSS("border-radius", "8px");
    await expect(send).toHaveCSS("border-radius", "8px");
    await expect(send).toHaveCSS("box-shadow", / 0px 0px 0px 0px$/);

    await page.locator(".page").evaluate((node: HTMLElement) => {
      node.style.setProperty("--ccs-button-set-gap", "0px");
    });
    await expect(cancel).toHaveCSS("border-radius", "8px 0px 0px 8px");
    await expect(send).toHaveCSS("border-radius", "0px 8px 8px 0px");
    await expect(send).toHaveCSS("box-shadow", / -1px 0px 0px 0px$/);
  });
});
