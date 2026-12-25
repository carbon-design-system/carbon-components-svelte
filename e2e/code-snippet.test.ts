import { expect, test } from "./helpers/host";

test.describe("CodeSnippet", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/code-snippet.html");
  });

  test("renders single snippet with code", async ({ page }) => {
    const snippet = page.getByTestId("snippet-single");
    await expect(snippet).toBeVisible();
    await expect(snippet.locator("code")).toHaveText("const x = 1;");
  });

  test("renders multi snippet with code", async ({ page }) => {
    const snippet = page.getByTestId("snippet-multi");
    await expect(snippet).toBeVisible();
    await expect(snippet.locator("code")).toContainText("function example()");
  });

  test("the last glyph is clear of the copy button at the horizontal scroll end", async ({
    page,
  }) => {
    const snippet = page.getByTestId("snippet-long-line-copy");
    const container = snippet.locator(".bx--snippet-container");
    await container.evaluate((element) => {
      element.scrollLeft = element.scrollWidth;
    });
    const geometry = await snippet.evaluate((root) => {
      const code = root.querySelector("code");
      const button = root.querySelector(".bx--copy-btn");
      if (!code || !button) throw new Error("Missing code or copy button");
      const walker = document.createTreeWalker(code, NodeFilter.SHOW_TEXT);
      let node: Text | null = null;
      let text = walker.nextNode();
      while (text) {
        if (text instanceof Text && text.length) node = text;
        text = walker.nextNode();
      }
      if (!node) throw new Error("Missing text");
      const range = document.createRange();
      range.setStart(node, node.length - 1);
      range.setEnd(node, node.length);
      return {
        lastRight: range.getBoundingClientRect().right,
        buttonLeft: button.getBoundingClientRect().left,
      };
    });
    expect(geometry.lastRight).toBeLessThanOrEqual(geometry.buttonLeft + 1);
  });

  test("the horizontal fade disappears at the end and returns when scrolling back", async ({
    page,
  }) => {
    const container = page
      .getByTestId("snippet-long-line-no-copy")
      .locator(".bx--snippet-container");
    const hasFade = () =>
      container.evaluate((el) =>
        getComputedStyle(el).maskImage.includes("rgba(0, 0, 0, 0)"),
      );
    await expect.poll(hasFade).toBe(true);
    await container.evaluate((el) => {
      el.scrollLeft = el.scrollWidth;
    });
    await expect.poll(hasFade).toBe(false);
    await container.evaluate((el) => {
      el.scrollLeft = 0;
    });
    await expect.poll(hasFade).toBe(true);
  });

  test("wrapped and short snippets do not need a horizontal fade", async ({
    page,
  }) => {
    for (const testId of [
      "snippet-long-line-wrapped",
      "snippet-no-horizontal-overflow",
    ]) {
      const container = page
        .getByTestId(testId)
        .locator(".bx--snippet-container");
      const width = await container.evaluate((el) => ({
        scroll: el.scrollWidth,
        client: el.clientWidth,
      }));
      expect(width.scroll).toBeLessThanOrEqual(width.client);
      await expect
        .poll(() =>
          container.evaluate((el) =>
            getComputedStyle(el).maskImage.includes("rgba(0, 0, 0, 0)"),
          ),
        )
        .toBe(false);
    }
  });

  test("updates the horizontal fade after content changes without an expand button", async ({
    page,
  }) => {
    const container = page
      .getByTestId("snippet-dynamic-long-line")
      .locator(".bx--snippet-container");
    const toggle = page.getByTestId("toggle-long-line");
    await expect(container).not.toHaveClass(
      /bx--snippet-container--fade-right/,
    );
    await toggle.click();
    await expect(container).toHaveClass(/bx--snippet-container--fade-right/);
    await toggle.click();
    await expect(container).not.toHaveClass(
      /bx--snippet-container--fade-right/,
    );
  });

  test("multi snippet shows expand button when content exceeds height", async ({
    page,
  }) => {
    const snippet = page.getByTestId("snippet-multi");
    const showMore = snippet.getByRole("button", { name: /show more/i });
    await expect(showMore).toBeVisible();
  });

  test("multi snippet expands and collapses on show more/less click", async ({
    page,
  }) => {
    const snippet = page.getByTestId("snippet-multi");
    const showMore = snippet.getByRole("button", { name: /show more/i });
    await showMore.click();

    await expect(snippet).toHaveClass(/bx--snippet--expand/);
    await expect(
      snippet.getByRole("button", { name: /show less/i }),
    ).toBeVisible();

    const showLess = snippet.getByRole("button", { name: /show less/i });
    await showLess.click();

    await expect(snippet).not.toHaveClass(/bx--snippet--expand/);
    await expect(showMore).toBeVisible();
  });

  test("multi snippet expanded content is visible and has greater height", async ({
    page,
  }) => {
    const snippet = page.getByTestId("snippet-multi");
    const codeBlock = snippet.locator("code");
    const collapsedHeight = (await codeBlock.boundingBox())?.height ?? 0;
    await snippet.getByRole("button", { name: /show more/i }).click();
    await expect(snippet).toHaveClass(/bx--snippet--expand/);
    const expandedHeight = (await codeBlock.boundingBox())?.height ?? 0;
    expect(expandedHeight).toBeGreaterThanOrEqual(collapsedHeight);
  });

  test("multi snippet hides expand button when content is below the threshold", async ({
    page,
  }) => {
    const snippet = page.getByTestId("snippet-multi-short");
    await expect(snippet).toBeVisible();
    await expect(
      snippet.getByRole("button", { name: /show more/i }),
    ).toBeHidden();
  });

  test("keeps room below the code only for the expand button", async ({
    page,
  }) => {
    const paddingBottom = (testId: string) =>
      page
        .getByTestId(testId)
        .locator("pre")
        .evaluate((el) => getComputedStyle(el).paddingBottom);
    expect(await paddingBottom("snippet-multi")).toBe("24px");
    expect(await paddingBottom("snippet-multi-short")).toBe("0px");
  });

  test("multi snippet hides expand button when content fits but padding exceeds the threshold", async ({
    page,
  }) => {
    const snippet = page.getByTestId("snippet-multi-boundary");
    await expect(snippet).toBeVisible();
    await expect(
      snippet.getByRole("button", { name: /show more/i }),
    ).toBeHidden();
  });

  test("a hidden snippet has its expand button when it becomes visible", async ({
    page,
  }) => {
    // A hidden snippet can't be measured, so its line count decides.
    const snippet = page.getByTestId("snippet-multi-hidden");
    await expect(snippet.locator(".bx--snippet-btn--expand")).toHaveCount(1);

    await page.getByTestId("toggle-hidden-snippet").click();

    await expect(
      snippet.getByRole("button", { name: /show more/i }),
    ).toBeVisible();
  });

  test("expand button appears when content grows past the threshold", async ({
    page,
  }) => {
    const snippet = page.getByTestId("snippet-multi-dynamic");
    const showMore = snippet.getByRole("button", { name: /show more/i });

    // Starts short: no overflow, no button.
    await expect(showMore).toBeHidden();

    await page.getByTestId("toggle-content-size").click();

    // Grows past the threshold: button appears.
    await expect(showMore).toBeVisible();
  });

  test("resets height when content shrinks below the threshold after expanding", async ({
    page,
  }) => {
    const snippet = page.getByTestId("snippet-multi-dynamic");

    // Grow content, then expand.
    await page.getByTestId("toggle-content-size").click();
    await snippet.getByRole("button", { name: /show more/i }).click();
    await expect(snippet).toHaveClass(/bx--snippet--expand/);
    const expandedHeight = (await snippet.boundingBox())?.height ?? 0;

    // Shrink content back below the threshold.
    await page.getByTestId("toggle-content-size").click();

    // Button disappears, expanded state resets, and height collapses back down.
    await expect(
      snippet.getByRole("button", { name: /show (more|less)/i }),
    ).toBeHidden();
    await expect(snippet).not.toHaveClass(/bx--snippet--expand/);
    const shrunkHeight = (await snippet.boundingBox())?.height ?? 0;
    expect(shrunkHeight).toBeLessThan(expandedHeight);
  });

  test("lays out and resizes without a ResizeObserver loop error", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const errors: string[] = [];
      Object.assign(window, { loopErrors: errors });
      addEventListener("error", (event) => errors.push(event.message));
    });
    // Mount again with the listener in place.
    await page.goto("/code-snippet.html");
    const short = page.getByTestId("snippet-multi-short-expanded");
    await expect(short).toBeVisible();
    await expect(short).not.toHaveClass(/bx--snippet--expand/);
    await expect(
      page
        .getByTestId("snippet-multi-wraps-past-cap")
        .getByRole("button", { name: /show less/i }),
    ).toBeVisible();
    // Content that crosses the threshold, both ways.
    await page.getByTestId("toggle-content-size").click();
    await expect(
      page
        .getByTestId("snippet-multi-dynamic")
        .getByRole("button", { name: /show more/i }),
    ).toBeVisible();
    await page.getByTestId("toggle-content-size").click();
    await expect(
      page
        .getByTestId("snippet-multi-dynamic")
        .getByRole("button", { name: /show more/i }),
    ).toBeHidden();
    await page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(resolve)),
    );

    expect(
      await page.evaluate(
        () => (window as unknown as { loopErrors: string[] }).loopErrors,
      ),
    ).toEqual([]);
  });

  test("copy button swaps to feedback icon during feedback window and reverts", async ({
    page,
  }) => {
    const copyButton = page.getByRole("button", {
      name: "Copy with feedback icon",
    });
    const feedbackIcon = copyButton.getByTestId("feedback-icon");

    await expect(feedbackIcon).toBeHidden();
    await copyButton.click();
    await expect(feedbackIcon).toBeVisible();
    await expect(feedbackIcon).toBeHidden();
  });
});
