import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

const BANNER = ".bx--shell-banner";

function tops(page: Page) {
  return page.evaluate(() => {
    const top = (selector: string) =>
      document.querySelector(selector)?.getBoundingClientRect().top ?? null;
    return {
      banner: document
        .querySelector(".bx--shell-banner")
        ?.getBoundingClientRect().height,
      header: top(".bx--header"),
      sideNav: top(".bx--side-nav"),
      panel: top(".bx--header-panel"),
      content: top(".bx--content"),
      queue: top(".bx--notification-queue"),
    };
  });
}

test.describe("above the header", () => {
  test("moves the header, side nav, panel, content and queue down by its height", async ({
    page,
  }) => {
    await page.goto("/shell-banner.html?panel&toast");
    await expect(page.locator(BANNER)).toBeVisible();
    await expect(page.locator(".bx--notification-queue")).toBeVisible();

    const { banner, header, sideNav, panel, content, queue } = await tops(page);
    expect(banner).toBe(40);
    expect(header).toBe(40);
    expect(sideNav).toBe(40 + 48);
    expect(panel).toBe(40 + 48);
    expect(content).toBe(40 + 48);
    expect(queue).toBe(40 + 48);
  });

  test("stays one line on a wide screen and cuts long text, so the shell moves once", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 700, height: 640 });
    await page.goto("/shell-banner.html?wrap&dismissible");
    await expect(page.locator(BANNER)).toBeVisible();

    const { banner, header, sideNav, content } = await tops(page);
    expect(banner).toBe(40);
    expect(header).toBe(40);
    expect(sideNav).toBe(40 + 48);
    expect(content).toBe(40 + 48);

    const cut = await page.evaluate(() => {
      const subtitle = document.querySelector(
        ".bx--shell-banner__subtitle",
      ) as HTMLElement;
      return {
        truncated: subtitle.scrollWidth > subtitle.clientWidth,
        title: subtitle.title,
        scrollWidth: document.documentElement.scrollWidth,
      };
    });
    expect(cut.truncated).toBe(true);
    // The title attribute holds the whole text.
    expect(cut.title.length).toBeGreaterThan(40);
    expect(cut.scrollWidth).toBe(700);
  });

  test("wraps on a phone, with the action below the text and the header below that", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto("/shell-banner.html?wrap&dismissible");
    await expect(page.locator(BANNER)).toBeVisible();

    const { banner, header } = await tops(page);
    expect(banner).toBeGreaterThan(100);
    expect(header).toBe(banner);

    const sizes = await page.evaluate(() => {
      const subtitle = document.querySelector(
        ".bx--shell-banner__subtitle",
      ) as HTMLElement;
      const action = document.querySelector(
        ".bx--inline-notification__action-button",
      ) as HTMLElement;
      return {
        cut: subtitle.scrollWidth > subtitle.clientWidth,
        textBottom: subtitle.getBoundingClientRect().bottom,
        actionTop: action.getBoundingClientRect().top,
        scrollWidth: document.documentElement.scrollWidth,
      };
    });
    expect(sizes.cut).toBe(false);
    expect(sizes.actionTop).toBeGreaterThanOrEqual(sizes.textBottom);
    expect(sizes.scrollWidth).toBe(320);
  });

  test("opens the other banners below the worst and moves the header with them", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/shell-banner.html?items");
    const more = page.getByRole("button", { name: "2 more" });
    await expect(more).toHaveAttribute("aria-expanded", "false");
    await expect(page.locator(".bx--shell-banner__title")).toHaveText([
      "Frankfurt is slow since 08:55.",
    ]);

    await more.click();
    await expect(
      page.getByRole("button", { name: "Show one" }),
    ).toHaveAttribute("aria-expanded", "true");
    await expect(page.locator(".bx--shell-banner__title")).toHaveText([
      "Frankfurt is slow since 08:55.",
      "Billing is read-only on Saturday, December 26.",
      "Reports have a new address.",
    ]);
    // The header follows in the next frame.
    await expect
      .poll(async () => {
        const { banner, header } = await tops(page);
        return header === banner;
      })
      .toBe(true);
    await parity(page).toHold("axe", { include: "#app" });
  });

  test("lights the hovered action of a light banner", async ({ page }) => {
    await page.goto("/shell-banner.html");
    const action = page.getByRole("button", { name: "Exit" });
    await action.hover();
    // The background fades in.
    await expect(action).toHaveCSS("background-color", "rgb(255, 255, 255)");
  });

  test("wraps a long action under the text at 320px in the content", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(
      "/shell-banner.html?placement=content&longAction&dismissible",
    );
    await expect(page.locator(BANNER)).toBeVisible();

    const sizes = await page.evaluate(() => {
      const box = (selector: string) =>
        (document.querySelector(selector) as Element).getBoundingClientRect();
      return {
        scrollWidth: document.documentElement.scrollWidth,
        text: box(".bx--shell-banner__text").width,
        textBottom: box(".bx--shell-banner__text").bottom,
        actionTop: box(".bx--inline-notification__action-button").top,
        close: box(".bx--inline-notification__close-button").right,
      };
    });
    expect(sizes.scrollWidth).toBe(320);
    expect(sizes.close).toBeLessThanOrEqual(320);
    // The text keeps its width; the action moves to the next line.
    expect(sizes.text).toBeGreaterThan(150);
    expect(sizes.actionTop).toBeGreaterThanOrEqual(sizes.textBottom);
  });

  test("returns the shell to the top when it is dismissed", async ({
    page,
  }) => {
    await page.goto("/shell-banner.html?dismissible");
    await page.getByRole("button", { name: "Dismiss banner" }).click();
    // The space is held until the pointer leaves it.
    await page.mouse.move(600, 500);

    await expect(page.locator(BANNER)).toHaveCount(0);
    const { header, sideNav, content } = await tops(page);
    expect(header).toBe(0);
    expect(sideNav).toBe(48);
    expect(content).toBe(48);
    expect(
      await page.evaluate(() =>
        document.documentElement.style.getPropertyValue("--ccs-shell-offset"),
      ),
    ).toBe("");
  });

  test("keeps the skip link first, below the banner", async ({ page }) => {
    await page.goto("/shell-banner.html");
    await page.keyboard.press("Tab");

    const skip = page.getByRole("link", { name: "Skip to main content" });
    await expect(skip).toBeFocused();
    // The focused link keeps the 1px negative margin of its hidden state.
    const box = await skip.boundingBox();
    expect(box?.y).toBe(40 - 1);
  });

  test("holds its space under the pointer after a click closes it", async ({
    page,
  }) => {
    await page.goto("/shell-banner.html?dismissible");
    const close = page.getByRole("button", { name: "Dismiss banner" });
    const box = await close.boundingBox();
    if (!box) throw new Error("no close button");
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.move(box.x, box.y + 2);

    // Closed for assistive technology, and the header has not moved.
    const banner = page.locator(".bx--shell-banner--held");
    await expect(banner).toHaveAttribute("aria-hidden", "true");
    await expect(
      page.getByRole("region", { name: "Impersonation" }),
    ).toHaveCount(0);
    expect((await tops(page)).header).toBe(40);

    // Leaving releases the space.
    await page.mouse.move(600, 500);
    await expect(page.locator(BANNER)).toHaveCount(0);
    expect((await tops(page)).header).toBe(0);
  });

  test("collapses at once when the keyboard closes it", async ({ page }) => {
    await page.goto("/shell-banner.html?dismissible");
    await page.getByRole("button", { name: "Dismiss banner" }).focus();
    await page.keyboard.press("Enter");

    await expect(page.locator(BANNER)).toHaveCount(0);
    expect((await tops(page)).header).toBe(0);
  });

  test("releases a held space when the page scrolls", async ({ page }) => {
    await page.goto("/shell-banner.html?dismissible");
    await page.getByRole("button", { name: "Dismiss banner" }).click();
    await expect(page.locator(".bx--shell-banner--held")).toHaveCount(1);

    await page.mouse.wheel(0, 200);
    await expect(page.locator(BANNER)).toHaveCount(0);
  });

  test("stays dismissed after a reload", async ({ page }) => {
    await page.goto("/shell-banner.html?dismissible&dismissId=release-2");
    await page.getByRole("button", { name: "Dismiss banner" }).click();
    await page.mouse.move(600, 500);
    await expect(page.locator(BANNER)).toHaveCount(0);

    await page.reload();
    await expect(page.locator(".bx--header")).toBeVisible();
    await expect(page.locator(BANNER)).toHaveCount(0);
    expect((await tops(page)).header).toBe(0);

    await page.goto("/shell-banner.html?dismissible&dismissId=release-3");
    await expect(page.locator(BANNER)).toBeVisible();
  });
});

test.describe("in the content", () => {
  for (const [name, query] of [
    ["rail", ""],
    ["resizable", "&resizable"],
  ] as const) {
    test(`aligns with Content beside a ${name} side nav`, async ({ page }) => {
      await page.goto(`/shell-banner.html?placement=content${query}`);
      await expect(page.locator(BANNER)).toBeVisible();

      const edges = await page.evaluate(() => {
        const left = (selector: string) =>
          document.querySelector(selector)?.getBoundingClientRect().left;
        return {
          content: left(".bx--content"),
          banner: left(".bx--shell-banner"),
          nav: document.querySelector(".bx--side-nav")?.getBoundingClientRect()
            .right,
        };
      });
      expect(edges.banner).toBe(edges.content);
      expect(edges.banner).toBe(edges.nav);
    });
  }

  test("sticks under the header while the page scrolls", async ({ page }) => {
    await page.goto("/shell-banner.html?placement=content&sticky");
    await page.mouse.wheel(0, 600);

    await expect
      .poll(() =>
        page.evaluate(
          () =>
            document.querySelector(".bx--shell-banner")?.getBoundingClientRect()
              .top,
        ),
      )
      .toBe(48);
  });

  test("sticks under an above-header banner too", async ({ page }) => {
    await page.goto("/shell-banner.html?placement=content&sticky");
    await page.evaluate(() => {
      document.documentElement.style.setProperty("--ccs-shell-offset", "40px");
    });
    await page.mouse.wheel(0, 600);

    await expect
      .poll(() =>
        page.evaluate(
          () =>
            document.querySelector(".bx--shell-banner")?.getBoundingClientRect()
              .top,
        ),
      )
      .toBe(88);
  });
});

test.describe("RTL", () => {
  test("draws the accent on the right edge", async ({ page }) => {
    await page.goto("/shell-banner.html");
    await page.evaluate(() => {
      document.documentElement.dir = "rtl";
    });

    const widths = await page.evaluate(() => {
      const style = getComputedStyle(
        document.querySelector(".bx--shell-banner") as Element,
      );
      return [style.borderLeftWidth, style.borderRightWidth];
    });
    expect(widths).toEqual(["0px", "3px"]);
  });

  test("shows the kind's icon in the thin tab", async ({ page }) => {
    await page.goto("/shell-banner.html?thin");
    const icon = page.locator(`${BANNER} .bx--inline-notification__icon`);

    await expect(icon).toBeVisible();
    const [iconBox, titleBox] = await Promise.all([
      icon.boundingBox(),
      page.locator(`${BANNER} .bx--shell-banner__title`).boundingBox(),
    ]);
    if (!iconBox || !titleBox) throw new Error("no icon or title");
    // Centered on the title, before it.
    expect(
      Math.abs(
        iconBox.y + iconBox.height / 2 - (titleBox.y + titleBox.height / 2),
      ),
    ).toBeLessThanOrEqual(0.5);
    expect(iconBox.x + iconBox.width).toBeLessThanOrEqual(titleBox.x);
  });

  test("centers the thin tab on the viewport", async ({ page }) => {
    await page.goto("/shell-banner.html?thin&dismissible");
    await page.evaluate(() => {
      document.documentElement.dir = "rtl";
    });

    const center = await page.evaluate(() => {
      const box = document
        .querySelector(".bx--shell-banner__body")
        ?.getBoundingClientRect();
      return box ? box.left + box.width / 2 - innerWidth / 2 : null;
    });
    expect(Math.abs(center ?? Number.NaN)).toBeLessThanOrEqual(1);
  });
});

test.describe("forced colors", () => {
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ forcedColors: "active" });
  });

  test("keeps the banner's edge and its height", async ({ page }) => {
    await page.goto("/shell-banner.html");
    await expect(page.locator(BANNER)).toBeVisible();

    const { outline, accent, height } = await page.evaluate(() => {
      const banner = document.querySelector(".bx--shell-banner") as Element;
      const style = getComputedStyle(banner);
      return {
        outline: `${style.outlineStyle} ${style.outlineWidth}`,
        accent: style.borderLeftWidth,
        height: banner.getBoundingClientRect().height,
      };
    });
    expect(outline).toBe("solid 1px");
    expect(accent).toBe("3px");
    expect(height).toBe(40);
  });

  test("keeps the close icon of a high contrast banner visible", async ({
    page,
  }) => {
    await page.goto("/shell-banner.html?highContrast&dismissible");
    await expect(page.locator(BANNER)).toBeVisible();

    const { fill, canvas } = await page.evaluate(() => {
      const probe = document.createElement("div");
      probe.style.backgroundColor = "ButtonText";
      document.body.append(probe);
      const buttonText = getComputedStyle(probe).backgroundColor;
      probe.remove();
      const icon = document.querySelector(
        ".bx--shell-banner .bx--inline-notification__close-icon",
      ) as Element;
      return { fill: getComputedStyle(icon).fill, canvas: buttonText };
    });
    expect(fill).toBe(canvas);
  });

  test("rings the close button only when it has focus", async ({ page }) => {
    await page.goto("/shell-banner.html?dismissible");
    const close = page.getByRole("button", { name: "Dismiss banner" });
    const outline = () =>
      close.evaluate((el) => {
        const s = getComputedStyle(el);
        return s.outlineStyle === "none" ? "none" : s.outlineWidth;
      });

    expect(await outline()).toBe("none");
    await close.focus();
    expect(await outline()).toBe("2px");
  });

  test("draws the thin strip as a border", async ({ page }) => {
    await page.goto("/shell-banner.html?thin");
    await expect(page.locator(BANNER)).toBeVisible();

    const strip = await page.evaluate(() => {
      const style = getComputedStyle(
        document.querySelector(".bx--shell-banner") as Element,
      );
      return [style.borderBottomStyle, style.borderBottomWidth];
    });
    expect(strip).toEqual(["solid", "4px"]);
  });
});

test.describe("accessibility", () => {
  for (const [name, query] of [
    ["above the header", "dismissible&wrap"],
    ["in the content", "placement=content&dismissible&kind=error"],
    ["thin", "thin&dismissible"],
    ["high contrast", "highContrast&dismissible"],
  ] as const) {
    test(`${name} has no detectable violations`, async ({ page }) => {
      await page.goto(`/shell-banner.html?${query}`);
      await expect(page.locator(BANNER)).toBeVisible();

      await parity(page).toHold("axe", { include: "#app" });
    });
  }

  test("has no detectable violations in Gray 100", async ({ page }) => {
    await page.goto("/shell-banner.html?dismissible");
    await page.evaluate(() => {
      document.documentElement.classList.add("bx--g100");
    });

    await parity(page).toHold("axe", { include: BANNER });
  });
});

test("a light banner's action shows a blue focus ring", async ({ page }) => {
  await page.goto("/shell-banner.html");
  const action = page
    .locator(
      ".bx--shell-banner--low-contrast .bx--inline-notification__action-button",
    )
    .first();
  await action.focus();
  // The dark banner's white ring reads 1.1:1 on the light banner's fill.
  await expect(action).toHaveCSS("outline-color", "rgb(15, 98, 254)");
});
