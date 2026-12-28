import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

const FACE = ".bx--agent-avatar__face";

test.describe("AgentAvatar", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/agent-avatar.html");
  });

  test("is a square on whole pixels in five sizes", async ({ page }) => {
    const boxes = await page.evaluate(() =>
      ["xs", "sm", "md", "lg", "xl"].map((size) => {
        const face = document.querySelector(
          `[data-testid=${size}] .bx--agent-avatar__face`,
        );
        const box = face?.getBoundingClientRect();
        const creature = face?.querySelector("svg")?.getBoundingClientRect();
        if (!box || !creature) return [];
        return [
          box.width,
          box.height,
          creature.width / 5,
          creature.left - box.left,
          creature.top - box.top,
        ];
      }),
    );
    expect(boxes).toEqual([
      [16, 16, 2, 3, 3],
      [24, 24, 3, 4, 4],
      [32, 32, 4, 6, 6],
      [48, 48, 6, 9, 9],
      [64, 64, 8, 12, 12],
    ]);
  });

  test("has the color of its owner, and gray when it is paused", async ({
    page,
  }) => {
    const fill = (selector: string) =>
      page
        .locator(selector)
        .evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(await fill(`[data-testid=auto] ${FACE}`)).toBe(
      await fill("[data-testid=auto] .bx--user-avatar"),
    );
    // Gray 60
    expect(await fill(`[data-testid=md] [aria-label*=stopped] ${FACE}`)).toBe(
      "rgb(111, 111, 111)",
    );
  });

  test("takes the size of a UserAvatarGroup, which then stands side by side", async ({
    page,
  }) => {
    const boxes = await page.getByTestId("group").evaluate((group) =>
      Array.from(
        group.querySelectorAll(
          ".bx--user-avatar, .bx--agent-avatar:not([data-overflow])",
        ),
        (el) => {
          const { left, right, width } = el.getBoundingClientRect();
          return { left, right, width };
        },
      ),
    );
    expect(boxes.map(({ width }) => width)).toEqual([48, 48, 48, 48, 48]);
    const gaps = boxes
      .slice(1)
      .map(({ left }, index) => left - boxes[index].right);
    expect(gaps).toEqual([2, 2, 2, 2]);
  });

  test("draws the sign over the next avatar of a group", async ({ page }) => {
    const covered = await page.getByTestId("group").evaluate((group) => {
      const sign = group.querySelector(".bx--agent-avatar__sign");
      if (!sign) return null;
      const { right, top, height } = sign.getBoundingClientRect();
      const hit = document.elementFromPoint(right - 1, top + height / 2);
      return !sign.contains(hit);
    });
    expect(covered).toBe(false);
  });

  test("keeps the creature and the shape of each sign in high contrast", async ({
    page,
  }) => {
    await page.emulateMedia({ forcedColors: "active" });
    const drawn = await page.getByTestId("sm").evaluate((row) => {
      const face = row.querySelector(".bx--agent-avatar__face");
      const creature = face?.querySelector("path");
      const probe = document.createElement("div");
      probe.style.cssText = "background: Canvas; color: CanvasText";
      row.append(probe);
      const { backgroundColor: canvas, color: text } = getComputedStyle(probe);
      return {
        canvas,
        text,
        face: face && getComputedStyle(face).backgroundColor,
        creature: creature && getComputedStyle(creature).fill,
        signs: Array.from(
          row.querySelectorAll(".bx--agent-avatar__sign"),
          (sign) => {
            const { backgroundColor, borderRadius, borderInlineWidth } =
              getComputedStyle(sign);
            return [backgroundColor, borderRadius, borderInlineWidth];
          },
        ),
      };
    });
    expect(drawn.face).toBe(drawn.text);
    expect(drawn.creature).toBe(drawn.canvas);
    expect(drawn.signs).toEqual([
      [drawn.text, "50%", "0px"],
      [drawn.text, "0px", "0px"],
      [drawn.canvas, "0px", "3px"],
    ]);
  });

  test("has no detectable accessibility violations", async ({ page }) => {
    await parity(page).toHold("axe", { include: "#app" });
  });
});
