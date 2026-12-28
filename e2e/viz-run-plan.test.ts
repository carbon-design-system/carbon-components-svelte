import { pixels } from "plautus";
import type { Page } from "statius/test";
import { testAxeInThemes } from "./helpers/axe-themes";
import { expect, test } from "./helpers/host";
import { setDirection } from "./helpers/page";

/** The middle of a step, from the middle of the first one. */
const middles = (page: Page, id: string) =>
  page.getByTestId(id).evaluate((node) => {
    const steps = [...node.querySelectorAll(".bx--viz-plan__step")].map(
      (step) => {
        const { x, y, width, height } = step.getBoundingClientRect();
        const name = step.querySelector(".bx--viz-plan__label")?.textContent;
        return { name: name ?? "", x: x + width / 2, y: y + height / 2 };
      },
    );
    return Object.fromEntries(
      steps.map(({ name, x, y }) => [
        name,
        [Math.round(x - steps[0].x), Math.round(y - steps[0].y)],
      ]),
    );
  });

test.describe("viz run plan", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1240, height: 1000 });
    await page.goto("/viz-run-plan.html");
    await expect(page.getByTestId("incident")).toBeVisible();
  });

  testAxeInThemes();

  for (const dir of ["ltr", "rtl"] as const) {
    test(`a sequence stays on one line past branches and loops in ${dir}`, async ({
      page,
    }) => {
      await setDirection(page, dir);
      const at = await middles(page, "incident");
      const line = ["Changes", "Fix", "Test buy", "Ada Lind", "Release"];
      expect(line.map((name) => at[name][1])).toEqual([0, 0, 0, 0, 0]);
      const steps = line.map((name) => Math.abs(at[name][0]));
      expect(steps).toEqual([...steps].sort((a, b) => a - b));
      expect(Math.sign(at.Fix[0])).toBe(dir === "ltr" ? 1 : -1);
      expect(at.Logs).toEqual([at.Changes[0], -at.Traffic[1]]);
    });
  }

  test("the lines out of steps at the start meet the next step", async ({
    page,
  }) => {
    const at = await middles(page, "release");
    expect(at.Package[1]).toBe(at.Types[1] / 2);
  });

  test("the line back of a vertical loop starts at the last of a row", async ({
    page,
  }) => {
    const plan = page.getByTestId("poster");
    await plan.scrollIntoViewIfNeeded();
    const clips = await plan.evaluate((node) => {
      const box = (text: string, selector: string) => {
        const label = [...node.querySelectorAll(".bx--viz-plan__label")].find(
          ({ textContent }) => textContent === text,
        );
        const { left, right, top, bottom } =
          label?.closest(selector)?.getBoundingClientRect() ?? new DOMRect();
        return { left, right, top, bottom };
      };
      const desktop = box("Desktop", ".bx--viz-plan__step");
      const phone = box("Phone", ".bx--viz-plan__step");
      const head = box("Print", ".bx--viz-plan__head");
      const middle = (phone.top + phone.bottom) / 2;
      return {
        between: {
          x: desktop.right + 1,
          y: desktop.top,
          width: phone.left - desktop.right - 2,
          height: desktop.bottom - desktop.top,
        },
        after: { x: phone.right + 1, y: middle - 1, width: 8, height: 2 },
        head: {
          x: (head.left + head.right) / 2,
          y: head.top + 4,
          width: (head.right - head.left) / 2 - 4,
          height: head.bottom - head.top - 4,
        },
      };
    });
    const surface = await plan.evaluate(
      () => getComputedStyle(document.body).backgroundColor,
    );
    const blank = async (clip: (typeof clips)["head"]) => {
      const image = await pixels(await page.screenshot({ clip }));
      const { color, share } = image.count([]).commonest ?? {};
      return color === surface ? share : 0;
    };
    expect(await blank(clips.between)).toBe(1);
    expect(await blank(clips.head)).toBe(1);
    expect(await blank(clips.after)).toBe(0);
  });

  test("the line into a group meets its first step", async ({ page }) => {
    const gaps = await page.getByTestId("build").evaluate((node) => {
      const docs = [...node.querySelectorAll(".bx--viz-plan__step")].find(
        (step) => step.textContent?.includes("Docs"),
      );
      const branch = docs?.closest(".bx--viz-plan__branch");
      const { top = 0, height = 0 } = docs?.getBoundingClientRect() ?? {};
      return [...(branch?.children ?? [])]
        .filter((part) => part.matches(".bx--viz-plan__stub"))
        .map((stub) =>
          Math.abs(stub.getBoundingClientRect().top - top - height / 2),
        );
    });
    expect(gaps).toHaveLength(2);
    for (const gap of gaps) expect(gap).toBeLessThanOrEqual(0.5);
  });

  test("runs from top to bottom when vertical, and fits a phone", async ({
    page,
  }) => {
    const at = await middles(page, "vertical");
    const line = ["Changes", "Fix", "Test buy", "Ada Lind", "Release"];
    expect(line.map((name) => at[name][0])).toEqual([0, 0, 0, 0, 0]);
    const steps = line.map((name) => at[name][1]);
    expect(steps).toEqual([...steps].sort((a, b) => a - b));
    const overflow = await page
      .getByTestId("vertical")
      .locator(".bx--viz-plan__scroll")
      .evaluate((node) => node.scrollWidth - node.clientWidth);
    expect(overflow).toBe(0);
  });

  test("a plan at the edge of a phone leaves the page its width", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    const widths = await page.evaluate(() => {
      const plans = [...document.querySelectorAll(".bx--viz-plan")];
      document.getElementById("app")?.replaceChildren(...plans);
      document.body.style.margin = "0";
      const { scrollWidth, clientWidth } = document.documentElement;
      const scrolls = plans.some(
        ({ firstElementChild: box }) =>
          box && box.scrollWidth > box.clientWidth,
      );
      return { page: scrollWidth - clientWidth, scrolls };
    });
    expect(widths).toEqual({ page: 0, scrolls: true });
  });

  test("a stopped step has one sign that it stopped", async ({ page }) => {
    const signs = (id: string) =>
      page
        .getByTestId(id)
        .evaluate((plan) => [
          plan.querySelectorAll(".bx--viz-plan__icon--stopped").length,
          [...plan.querySelectorAll(".bx--viz-plan__stub--end")].filter(
            (end) => getComputedStyle(end, "::before").content !== "none",
          ).length,
        ]);
    expect(await signs("incident")).toEqual([0, 1]);
    expect(await signs("vertical")).toEqual([1, 0]);
  });

  test("the focus ring stands off a step and is not clipped", async ({
    page,
  }) => {
    const { offset, rooms } = await page.evaluate(() => {
      const button = document.querySelector<HTMLElement>(
        "button.bx--viz-plan__step",
      );
      button?.focus({ focusVisible: true } as FocusOptions);
      const { outlineOffset = "", outlineWidth = "" } = button
        ? getComputedStyle(button)
        : {};
      const offset = Number.parseFloat(outlineOffset);
      const ring = offset + Number.parseFloat(outlineWidth);
      const rooms: [string, number][] = [];
      for (const step of document.querySelectorAll(".bx--viz-plan__step")) {
        const at = step.getBoundingClientRect();
        const plan = step.closest(".bx--viz-plan__scroll");
        let box = step.parentElement;
        for (; box && box !== plan?.parentElement; box = box.parentElement) {
          if (getComputedStyle(box).overflowX === "visible") continue;
          const { top, bottom, left } = box.getBoundingClientRect();
          // A plan that scrolls has its far end out of the box.
          const right = left + box.scrollWidth;
          const sides = [at.top - top, bottom - at.bottom];
          sides.push(at.left - left, right - at.right);
          rooms.push([
            `${step.textContent?.trim()} in ${box.className}`,
            Math.min(...sides) - ring,
          ]);
        }
      }
      return { offset, rooms };
    });
    expect(offset).toBeGreaterThan(0);
    expect(rooms.filter(([, room]) => !(room >= -0.01))).toEqual([]);
    expect(rooms.length).toBeGreaterThan(0);
  });

  test("the arrow keys go to the next step and between branches", async ({
    page,
  }) => {
    const plan = page.getByTestId("incident");
    await plan.getByRole("button", { name: /Logs/ }).focus();
    await page.keyboard.press("ArrowDown");
    await expect(plan.getByRole("button", { name: /Changes/ })).toBeFocused();
    await page.keyboard.press("End");
    await expect(
      plan.getByRole("button", { name: /Release.*Incomplete$/ }),
    ).toBeFocused();
  });
});
