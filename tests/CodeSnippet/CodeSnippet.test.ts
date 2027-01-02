import { fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import CodeSnippet from "carbon-components-svelte/CodeSnippet/CodeSnippet.svelte";
import { tick } from "svelte";
import { expectInlineStyle } from "../utils/inline-style";
import {
  mockSnippetOverflowHeight,
  waitForSnippetMeasurement,
} from "../utils/mock-snippet-overflow-height";
import { stubResizeObserver } from "../utils/stub-resize-observer";
import { user } from "../utils/user";
import CodeSnippetAsync from "./CodeSnippetAsync.test.svelte";
import CodeSnippetBindShowMoreLess from "./CodeSnippetBindShowMoreLess.test.svelte";
import CodeSnippetCopyRef from "./CodeSnippetCopyRef.test.svelte";
import CodeSnippetDispatchGuard from "./CodeSnippetDispatchGuard.test.svelte";
import CodeSnippetSlotCopy from "./CodeSnippetSlotCopy.test.svelte";
import { mockClipboard, mockExecCommand } from "./helpers";

const singleCode = "npm install --save @carbon/icons";
const inlineProps = {
  type: "inline" as const,
  code: "npm install -g @carbon/cli",
};
const multilineCode = `node -v
npm -v
yarn -v`;
const longCode = `node -v
npm -v
yarn -v
git --version
python --version
java -version
docker --version
kubectl version`;

const snippetVariants = [
  { type: "single" as const, label: "Copy to clipboard" },
  { type: "inline" as const, label: /^Copy \S/ },
];

describe("CodeSnippet", () => {
  // Regression test for initial event dispatch in Svelte 5
  // https://github.com/carbon-design-system/carbon-components-svelte/issues/2527
  it("does not fire expand/collapse event on initial render when expanded is true", () => {
    const onExpand = vi.fn();
    const onCollapse = vi.fn();
    render(CodeSnippetDispatchGuard, {
      props: { expanded: true, onExpand, onCollapse },
    });

    expect(onExpand).not.toHaveBeenCalled();
    expect(onCollapse).not.toHaveBeenCalled();
  });

  it("renders the inline variant's skeleton inline, as wide as its code", () => {
    const { container } = render(CodeSnippet, {
      props: { type: "inline", skeleton: true, code: "rm -rf node_modules/" },
    });

    const skeleton = container.querySelector(".bx--skeleton");
    expect(skeleton?.tagName).toBe("SPAN");
    expect(skeleton).toHaveClass("bx--snippet--inline");
    expectInlineStyle(skeleton, { "--ccs-code-snippet-chars": "20" });
  });

  it("announces copy feedback for the inline variant", async () => {
    mockClipboard();

    render(CodeSnippet, { props: inlineProps });
    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("");

    await user.click(screen.getByRole("button", { name: /^Copy npm/ }));
    expect(status).toHaveTextContent("Copied!");
    expect(
      screen.getByRole("button", { name: /^Copy npm/ }),
    ).not.toHaveAttribute("aria-live");
  });

  it("names the inline copy button after its code", async () => {
    const { rerender } = render(CodeSnippet, { props: inlineProps });
    const button = screen.getByRole("button");
    expect(button).toHaveAccessibleName("Copy npm install -g @carbon/cli");
    expect(button).not.toHaveAccessibleDescription();

    await rerender({ code: "10.240.2.31" });
    expect(button).toHaveAccessibleName("Copy 10.240.2.31");
  });

  it("names the inline copy button after its slot", () => {
    render(CodeSnippetSlotCopy, { props: { type: "inline" } });
    expect(screen.getByRole("button")).toHaveAccessibleName("Copy npm i foo");
  });

  it.each([{ copyLabel: "Copy code" }, { "aria-label": "Copy code" }])(
    "keeps a label that is set as the inline name, described by the code (%o)",
    (label) => {
      render(CodeSnippet, { props: { ...inlineProps, ...label } });
      const button = screen.getByRole("button");
      expect(button).toHaveAccessibleName("Copy code");
      expect(button).toHaveAccessibleDescription("npm install -g @carbon/cli");
    },
  );

  it.each([
    { name: "copyLabel", props: { copyLabel: "" } },
    { name: "aria-label", props: { "aria-label": undefined } },
    { name: "aria-labelledby", props: { "aria-labelledby": undefined } },
  ])("keeps the default inline name when $name is unset", ({ props }) => {
    render(CodeSnippet, { props: { ...inlineProps, ...props } });
    expect(screen.getByRole("button")).toHaveAccessibleName(
      "Copy npm install -g @carbon/cli",
    );
  });

  it("joins a rest aria-describedby with the inline default", () => {
    render(CodeSnippet, {
      props: {
        type: "inline",
        code: "x",
        id: "snippet-1",
        "aria-labelledby": "label",
        "aria-describedby": "hint",
      },
    });
    const button = screen.getByRole("button");
    expect(button).toHaveAttribute("aria-labelledby", "label");
    expect(button).toHaveAttribute("aria-describedby", "snippet-1 hint");
  });

  it.each(snippetVariants)(
    "async copy delays feedback until resolved ($type)",
    async ({ type, label }) => {
      let resolveCopy: () => void = () => {};
      const copy = vi.fn(
        () =>
          new Promise<void>((resolve) => {
            resolveCopy = resolve;
          }),
      );

      render(CodeSnippetAsync, { props: { type, copy } });

      const button = screen.getByRole("button", { name: label });
      // Feedback is portalled by default.
      expect(button).toHaveClass("bx--copy-btn--portal-active");
      fireEvent.click(button);
      await Promise.resolve();

      expect(copy).toHaveBeenCalledTimes(1);
      expect(button).toHaveAttribute("aria-busy", "true");
      expect(button).not.toHaveClass("bx--copy-btn--fade-in");

      resolveCopy();
      await waitFor(() => {
        expect(button).toHaveClass("bx--copy-btn--fade-in");
      });

      expect(button).not.toHaveAttribute("aria-busy");
      // Feedback is portalled by default.
      const portal = document.querySelector("[data-floating-portal]");
      expect(
        portal?.querySelector(".bx--tooltip-portal__content"),
      ).toHaveTextContent("Copied!");
    },
  );

  it.each(snippetVariants)(
    "forwards tooltipPosition to the portalled feedback tooltip ($type)",
    async ({ type, label }) => {
      render(CodeSnippetAsync, {
        props: {
          type,
          copy: () => Promise.resolve(),
          tooltipPosition: "right",
        },
      });

      const button = screen.getByRole("button", { name: label });
      await user.click(button);

      await waitFor(() => {
        const portal = document.querySelector("[data-floating-portal]");
        expect(portal).toHaveAttribute("data-floating-direction", "right");
      });
    },
  );

  it.each(snippetVariants)(
    "async copy failure shows error feedback ($type)",
    async ({ type, label }) => {
      const error = new Error("copy failed");
      const copy = vi.fn().mockRejectedValue(error);
      const onCopyError = vi.fn();

      render(CodeSnippetAsync, {
        props: { type, copy, onCopyError },
      });

      const button = screen.getByRole("button", { name: label });
      await user.click(button);

      expect(onCopyError).toHaveBeenCalledWith({ error });
      expect(button).toHaveClass("bx--copy-btn--fade-in");

      const portal = document.querySelector("[data-floating-portal]");
      expect(
        portal?.querySelector(".bx--tooltip-portal__content"),
      ).toHaveTextContent("Failed to copy");
      expect(screen.queryByText("Copied!")).toBeNull();
    },
  );

  it.each(snippetVariants)(
    "should not copy again while async copy is pending ($type)",
    async ({ type, label }) => {
      let resolveCopy: () => void = () => {};
      const copy = vi.fn(
        () =>
          new Promise<void>((resolve) => {
            resolveCopy = resolve;
          }),
      );
      const onCopy = vi.fn();

      render(CodeSnippetAsync, { props: { type, copy, onCopy } });

      const button = screen.getByRole("button", { name: label });
      fireEvent.click(button);
      await Promise.resolve();
      await user.click(button);

      expect(copy).toHaveBeenCalledTimes(1);
      expect(onCopy).not.toHaveBeenCalled();

      resolveCopy();
      await waitFor(() => {
        expect(onCopy).toHaveBeenCalledTimes(1);
      });
    },
  );

  it("should fade only the scroll edges with more content", async () => {
    const { container } = render(CodeSnippet, {
      props: { type: "multi", code: multilineCode },
    });
    const snippetContainer = container.querySelector(".bx--snippet-container");
    assert(snippetContainer);

    // jsdom never lays out text, so scrollHeight/clientHeight always read 0.
    // Fake an overflowing container: 300px of content in a 100px viewport.
    Object.defineProperty(snippetContainer, "scrollHeight", {
      configurable: true,
      value: 300,
    });
    Object.defineProperty(snippetContainer, "clientHeight", {
      configurable: true,
      value: 100,
    });

    // At the top: nothing above to fade, but more content below.
    await fireEvent.scroll(snippetContainer);
    expect(snippetContainer).not.toHaveClass("bx--snippet-container--fade-top");
    expect(snippetContainer).toHaveClass("bx--snippet-container--fade-bottom");

    // Scrolled to the middle: both edges still have more content.
    snippetContainer.scrollTop = 100;
    await fireEvent.scroll(snippetContainer);
    expect(snippetContainer).toHaveClass("bx--snippet-container--fade-top");
    expect(snippetContainer).toHaveClass("bx--snippet-container--fade-bottom");

    // Scrolled to the bottom: nothing left below to fade.
    snippetContainer.scrollTop = 200;
    await fireEvent.scroll(snippetContainer);
    expect(snippetContainer).toHaveClass("bx--snippet-container--fade-top");
    expect(snippetContainer).not.toHaveClass(
      "bx--snippet-container--fade-bottom",
    );
  });

  it("should expand and collapse expandable snippet", async () => {
    mockSnippetOverflowHeight();
    const onExpand = vi.fn();
    const onCollapse = vi.fn();
    const { container } = render(CodeSnippetDispatchGuard, {
      props: { onExpand, onCollapse },
    });
    await waitForSnippetMeasurement();

    expect(
      container.querySelector(".bx--snippet--expand"),
    ).not.toBeInTheDocument();

    const showMoreButton = await screen.findByText("Show more");
    await user.click(showMoreButton);

    expect(container.querySelector(".bx--snippet--expand")).toBeInTheDocument();
    expect(screen.getByText("Show less")).toBeInTheDocument();
    expect(onExpand).toHaveBeenCalledTimes(1);
    expect(onCollapse).not.toHaveBeenCalled();

    const showLessButton = screen.getByText("Show less");
    await user.click(showLessButton);

    expect(
      container.querySelector(".bx--snippet--expand"),
    ).not.toBeInTheDocument();
    expect(screen.getByText("Show more")).toBeInTheDocument();
    expect(onExpand).toHaveBeenCalledTimes(1);
    expect(onCollapse).toHaveBeenCalledTimes(1);
  });

  it("should set aria-expanded and aria-controls on the show-more button", async () => {
    mockSnippetOverflowHeight();
    const { container } = render(CodeSnippet, {
      props: { type: "multi", code: longCode },
    });
    await waitForSnippetMeasurement();

    const showMoreButton = await screen.findByText("Show more");
    const button = showMoreButton.closest("button");
    assert(button);
    expect(button).toHaveAttribute("aria-expanded", "false");

    const controlsId = button.getAttribute("aria-controls");
    assert(controlsId);
    const codeContainer = document.getElementById(controlsId);
    assert(codeContainer);
    expect(codeContainer).toHaveClass("bx--snippet-container");

    // Chevron should not duplicate the button's accessible name
    const chevron = container.querySelector(".bx--icon-chevron--down");
    assert(chevron);
    expect(chevron).toHaveAttribute("aria-hidden", "true");
    expect(chevron).not.toHaveAttribute("aria-label");

    await user.click(button);

    expect(button).toHaveAttribute("aria-expanded", "true");
  });

  it("should render expanded by default", async () => {
    mockSnippetOverflowHeight();
    const { container } = render(CodeSnippet, {
      props: { type: "multi", expanded: true, code: longCode },
    });
    await waitForSnippetMeasurement();

    expect(container.querySelector(".bx--snippet--expand")).toBeInTheDocument();
    expect(await screen.findByText("Show less")).toBeInTheDocument();

    await user.click(screen.getByText("Show less"));

    expect(
      container.querySelector(".bx--snippet--expand"),
    ).not.toBeInTheDocument();
    expect(screen.getByText("Show more")).toBeInTheDocument();
  });

  it.each([
    { props: { maxCollapsedNumberOfRows: 0 }, canExpand: false },
    {
      props: { maxCollapsedNumberOfRows: 5, maxExpandedNumberOfRows: 5 },
      canExpand: false,
    },
    {
      props: { maxCollapsedNumberOfRows: 5, maxExpandedNumberOfRows: 3 },
      canExpand: false,
    },
    {
      props: { maxCollapsedNumberOfRows: 5, maxExpandedNumberOfRows: 6 },
      canExpand: true,
    },
    {
      props: { maxCollapsedNumberOfRows: 5, maxExpandedNumberOfRows: 0 },
      canExpand: true,
    },
  ])(
    "shows Show more only when expanding reveals more rows ($props)",
    async ({ props, canExpand }) => {
      mockSnippetOverflowHeight(1000);
      const { container } = render(CodeSnippet, {
        props: { type: "multi", code: longCode, ...props },
      });
      await waitForSnippetMeasurement();

      // The room below the code for the button follows the button.
      const snippet = container.querySelector(".bx--snippet");
      if (canExpand) {
        expect(await screen.findByText("Show more")).toBeInTheDocument();
        expect(snippet).toHaveClass("bx--snippet--has-expand");
      } else {
        expect(screen.queryByText("Show more")).not.toBeInTheDocument();
        expect(snippet).not.toHaveClass("bx--snippet--has-expand");
      }
    },
  );

  it("disables the Show more button when disabled", async () => {
    mockSnippetOverflowHeight();
    render(CodeSnippet, {
      props: { type: "multi", disabled: true, code: longCode },
    });
    await waitForSnippetMeasurement();

    expect(
      await screen.findByRole("button", { name: /Show more/ }),
    ).toBeDisabled();
  });

  // An emptied <pre> still has its padding box, so it must clear
  // the expand control; only a hidden snippet (no box) keeps its state.
  it("drops show more when the code is cleared, but not while hidden", async () => {
    const { targets, deliver } = stubResizeObserver();
    const resize = () => deliver([...targets].map((target) => ({ target })));
    const nativeGetComputedStyle = window.getComputedStyle;
    const style = vi
      .spyOn(window, "getComputedStyle")
      .mockImplementation((element) =>
        element.tagName === "PRE"
          ? ({
              paddingTop: "0px",
              paddingBottom: "24px",
            } as CSSStyleDeclaration)
          : nativeGetComputedStyle(element),
      );
    const rect = mockSnippetOverflowHeight(24 + 16 * 20);
    try {
      const code = Array.from({ length: 20 }, (_, i) => `line ${i}`).join("\n");
      const { container, rerender } = render(CodeSnippet, {
        props: { type: "multi", code },
      });
      await waitFor(() => expect(targets.size).toBe(2));
      resize();
      await user.click(await screen.findByText("Show more"));

      mockSnippetOverflowHeight(0);
      resize();
      await tick();
      expect(screen.getByText("Show less")).toBeInTheDocument();

      await rerender({ code: "" });
      mockSnippetOverflowHeight(24);
      resize();
      await waitForSnippetMeasurement();
      await tick();
      expect(screen.queryByText(/Show (more|less)/)).not.toBeInTheDocument();
      expect(
        container.querySelector(".bx--snippet--expand"),
      ).not.toBeInTheDocument();
    } finally {
      rect.mockRestore();
      style.mockRestore();
      vi.unstubAllGlobals();
    }
  });

  it("should copy text when copy button is clicked", async () => {
    const writeText = mockClipboard();

    const { container } = render(CodeSnippet, {
      props: { type: "single", code: singleCode },
    });

    expect(container.querySelector(".bx--snippet--single")).toBeInTheDocument();
    expect(
      screen.getByText("npm install --save @carbon/icons"),
    ).toBeInTheDocument();

    const copyButton = screen.getByLabelText("Copy to clipboard");
    assert(copyButton);

    await user.click(copyButton);
    expect(writeText).toHaveBeenCalledWith("npm install --save @carbon/icons");
    expect(screen.getByRole("status")).toHaveTextContent("Copied!");
  });

  it.each(snippetVariants)(
    "dispatches mouseenter:copy-button from $type snippet copy control",
    ({ type, label }) => {
      const onMouseEnterCopyButton = vi.fn();
      render(CodeSnippetAsync, {
        props: { type, onMouseEnterCopyButton },
      });

      fireEvent.mouseEnter(screen.getByRole("button", { name: label }));

      expect(onMouseEnterCopyButton).toHaveBeenCalledTimes(1);
      expect(onMouseEnterCopyButton.mock.calls[0][0]).toBeInstanceOf(
        MouseEvent,
      );
    },
  );

  it("forwards mouseenter on single snippet wrapper", () => {
    const onMouseEnter = vi.fn();
    const { container } = render(CodeSnippetAsync, {
      props: { type: "single", onMouseEnter },
    });

    const snippet = container.querySelector(".bx--snippet");
    assert(snippet);
    fireEvent.mouseEnter(snippet);

    expect(onMouseEnter).toHaveBeenCalledTimes(1);
  });

  it("forwards mouseenter from inline snippet copy control", () => {
    const onMouseEnter = vi.fn();
    render(CodeSnippetAsync, {
      props: { type: "inline", onMouseEnter },
    });

    fireEvent.mouseEnter(screen.getByRole("button"));

    expect(onMouseEnter).toHaveBeenCalledTimes(1);
  });

  it.each(snippetVariants)(
    "dispatches mouseleave:copy-button from $type snippet copy control",
    ({ type, label }) => {
      const onMouseleaveCopyButton = vi.fn();
      render(CodeSnippetAsync, {
        props: { type, onMouseleaveCopyButton },
      });

      const button = screen.getByRole("button", { name: label });
      fireEvent.mouseEnter(button);
      fireEvent.mouseLeave(button);

      expect(onMouseleaveCopyButton).toHaveBeenCalledTimes(1);
      expect(onMouseleaveCopyButton.mock.calls[0][0]).toBeInstanceOf(
        MouseEvent,
      );
    },
  );

  it.each(snippetVariants)(
    "default copy failure shows error feedback ($type)",
    async ({ type, label }) => {
      const onCopyError = vi.fn();
      mockClipboard(
        vi
          .fn<(text: string) => Promise<void>>()
          .mockRejectedValue(new Error("denied")),
      );
      mockExecCommand(false);

      render(CodeSnippetAsync, {
        props: { type, onCopyError },
      });

      await user.click(screen.getByRole("button", { name: label }));

      expect(onCopyError).toHaveBeenCalledWith({
        error: expect.any(Error),
      });
      expect(onCopyError.mock.calls[0][0].error.message).toBe("Failed to copy");
      // Single/multi also mirror the text into CopyButton's status region.
      expect(
        screen.getByText("Failed to copy", {
          ignore: "script, style, [role=status]",
        }),
      ).toBeInTheDocument();
      expect(screen.queryByText("Copied!")).toBeNull();
    },
  );

  it("should wrap text when wrapText is true", () => {
    const { container } = render(CodeSnippet, {
      props: { type: "multi", wrapText: true, code: longCode },
    });
    expect(
      container.querySelector(".bx--snippet--wraptext"),
    ).toBeInTheDocument();
  });

  it("defaults to a 15-row collapsed max-height for multi snippets", () => {
    const { container } = render(CodeSnippet, {
      props: {
        type: "multi",
        code: "line 1\nline 2\nline 3",
      },
    });
    const snippet = container.querySelector(".bx--snippet-container");
    expectInlineStyle(snippet, {
      "min-height": "3rem",
      "--ccs-snippet-max-height": "15rem",
    });
  });

  it("applies custom collapsed and expanded row counts to max-height", async () => {
    mockSnippetOverflowHeight(16 * 10);
    const { container } = render(CodeSnippet, {
      props: {
        type: "multi",
        code: "a\nb\nc\nd\ne\nf\ng\nh\ni\nj\nk",
        maxCollapsedNumberOfRows: 5,
        minCollapsedNumberOfRows: 2,
        maxExpandedNumberOfRows: 20,
        minExpandedNumberOfRows: 10,
      },
    });
    await waitForSnippetMeasurement();

    const snippet = container.querySelector(".bx--snippet-container");
    expectInlineStyle(snippet, {
      "min-height": "2rem",
      "--ccs-snippet-max-height": "5rem",
    });

    await user.click(await screen.findByText("Show more"));

    expectInlineStyle(snippet, {
      "min-height": "10rem",
      "--ccs-snippet-max-height": "20rem",
    });
  });

  it.each([
    {
      name: "minExpandedNumberOfRows 0 sets no min-height",
      props: { expanded: true, minExpandedNumberOfRows: 0 },
      expected: { "min-height": "", "--ccs-snippet-max-height": "none" },
    },
    {
      name: "maxExpandedNumberOfRows 0 sets max-height none",
      props: { expanded: true, maxExpandedNumberOfRows: 0 },
      expected: { "min-height": "16rem", "--ccs-snippet-max-height": "none" },
    },
    {
      name: "collapsed rows of 0 set neither",
      props: { minCollapsedNumberOfRows: 0, maxCollapsedNumberOfRows: 0 },
      expected: { "min-height": "", "--ccs-snippet-max-height": "" },
    },
  ])(
    "treats zero row counts as no constraint ($name)",
    async ({ props, expected }) => {
      mockSnippetOverflowHeight(1000);
      const { container } = render(CodeSnippet, {
        props: { type: "multi", code: longCode, ...props },
      });
      await waitForSnippetMeasurement();

      expectInlineStyle(
        container.querySelector(".bx--snippet-container"),
        expected,
      );
    },
  );

  it("scrolls overflowing content when showMoreLess is false", async () => {
    mockSnippetOverflowHeight();
    const { container } = render(CodeSnippet, {
      props: { type: "multi", showMoreLess: false, code: longCode },
    });
    await waitForSnippetMeasurement();
    const snippet = container.querySelector(".bx--snippet-container");
    expectInlineStyle(snippet, {
      "--ccs-snippet-max-height": "15rem",
      "overflow-y": "auto",
    });
    expect(screen.queryByText("Show more")).not.toBeInTheDocument();
  });

  // The exported `showMoreLess` prop is consumer-controlled and
  // must not be silently overwritten by the component's internal logic.
  it("does not overwrite bound showMoreLess prop", async () => {
    const { rerender } = render(CodeSnippetBindShowMoreLess, {
      props: { type: "multi", showMoreLess: true },
    });

    // Content is short and type is "multi"; the component's auto-hide must
    // not flip the consumer's bound value to false.
    expect(screen.getByTestId("bound-value")).toHaveTextContent("true");

    // Switching type away from "multi" must also not mutate the bound prop.
    await rerender({ type: "single", showMoreLess: true });
    expect(screen.getByTestId("bound-value")).toHaveTextContent("true");
  });

  it.each(snippetVariants)(
    "shows custom feedback after copying ($type)",
    async ({ type, label }) => {
      mockClipboard();
      render(CodeSnippet, {
        props: { type, code: singleCode, feedback: "Custom copied text!" },
      });

      await user.click(screen.getByRole("button", { name: label }));

      expect(screen.getByRole("status")).toHaveTextContent(
        "Custom copied text!",
      );
    },
  );

  it.each(snippetVariants)(
    "shows custom errorFeedback when copying fails ($type)",
    async ({ type, label }) => {
      render(CodeSnippet, {
        props: {
          type,
          code: singleCode,
          copy: () => Promise.reject(new Error("nope")),
          errorFeedback: "Custom failure",
        },
      });

      await user.click(screen.getByRole("button", { name: label }));

      expect(screen.getByRole("status")).toHaveTextContent("Custom failure");
    },
  );

  describe("inline feedback animation", () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it("fades out after the timeout and re-enables copy on animationend", async () => {
      const copy = vi.fn();
      render(CodeSnippet, {
        props: {
          ...inlineProps,
          copy,
          portalTooltip: false,
          feedbackTimeout: 100,
        },
      });
      const button = screen.getByRole("button", { name: /^Copy npm/ });

      await fireEvent.click(button);
      await vi.advanceTimersByTimeAsync(100);
      expect(button).toHaveClass("bx--copy-btn--fade-out");

      // Blocked while the fade-out animation is still running.
      await fireEvent.click(button);
      expect(copy).toHaveBeenCalledTimes(1);

      // jsdom-like environments may lack AnimationEvent, so set the name directly.
      await fireEvent(
        button,
        Object.assign(new Event("animationend", { bubbles: true }), {
          animationName: "hide-feedback",
        }),
      );
      expect(button).not.toHaveClass("bx--copy-btn--animating");

      await fireEvent.click(button);
      expect(copy).toHaveBeenCalledTimes(2);
    });
  });

  describe("copying without code", () => {
    let writeText: ReturnType<typeof mockClipboard>;

    beforeEach(() => {
      writeText = mockClipboard();
    });

    it.each(snippetVariants)(
      "copies the slot text with the default copy ($type)",
      async ({ type, label }) => {
        const onCopy = vi.fn();
        render(CodeSnippetSlotCopy, { props: { type, onCopy } });

        await user.click(screen.getByRole("button", { name: label }));

        expect(writeText).toHaveBeenCalledWith("npm i foo");
        expect(onCopy).toHaveBeenCalledTimes(1);
      },
    );

    it.each(snippetVariants)(
      "prefers code over the slot text ($type)",
      async ({ type, label }) => {
        const copy = vi.fn();
        render(CodeSnippetSlotCopy, {
          props: { type, copy, code: "override" },
        });

        await user.click(screen.getByRole("button", { name: label }));

        expect(copy).toHaveBeenCalledWith("override");
      },
    );

    it("prefers an empty code string over the slot text", async () => {
      const copy = vi.fn();
      render(CodeSnippetSlotCopy, {
        props: { type: "single", copy, code: "" },
      });

      await user.click(screen.getByLabelText("Copy to clipboard"));

      expect(copy).toHaveBeenCalledWith("");
    });

    it("copies an empty code string with the default copy", async () => {
      render(CodeSnippet, { props: { type: "inline", code: "" } });

      await user.click(screen.getByRole("button"));

      expect(writeText).toHaveBeenCalledWith("");
    });
  });

  // Rest props are spread to the span (inline, no copy button),
  // the copy button (inline), and the root div (single/multi).
  it.each([
    {
      props: { type: "inline", hideCopyButton: true },
      tag: "span",
      cls: "bx--snippet--inline",
    },
    { props: { type: "inline" }, tag: "button", cls: "bx--snippet--inline" },
    { props: { type: "single" }, tag: "div", cls: "bx--snippet--single" },
  ] as const)(
    "spreads rest props to the $tag ($props.type)",
    ({ props, tag, cls }) => {
      render(CodeSnippet, {
        props: { ...props, code: "code", "data-testid": "root" },
      });
      const root = screen.getByTestId("root");
      expect(root.tagName.toLowerCase()).toBe(tag);
      expect(root).toHaveClass(cls);
    },
  );

  // Textbox role must declare aria-readonly since the
  // container is non-editable (pairs textbox with WAI readonly pattern)
  it.each([
    { type: "single", disabled: false, multiline: null, tabindex: "0" },
    { type: "multi", disabled: false, multiline: "true", tabindex: "0" },
    { type: "single", disabled: true, multiline: null, tabindex: null },
    { type: "multi", disabled: true, multiline: "true", tabindex: null },
  ] as const)(
    "marks $type (disabled: $disabled) as a readonly textbox",
    ({ type, disabled, multiline, tabindex }) => {
      const { container } = render(CodeSnippet, {
        props: { type, disabled, code: multilineCode },
      });
      expect(
        container.querySelector(`.bx--snippet--${type}`),
      ).toBeInTheDocument();
      expect(container).toHaveTextContent("node -v");
      const snippet = container.querySelector(".bx--snippet-container");
      expect(snippet).toHaveAttribute("role", "textbox");
      expect(snippet).toHaveAttribute("aria-readonly", "true");
      expect(snippet?.getAttribute("aria-multiline")).toBe(multiline);
      expect(snippet?.getAttribute("tabindex")).toBe(tabindex);
    },
  );

  it.each(["single", "multi"] as const)(
    "removes the copy button when hideCopyButton is true ($type)",
    (type) => {
      const { container } = render(CodeSnippet, {
        props: { type, hideCopyButton: true, code: singleCode },
      });

      expect(screen.queryByRole("button")).not.toBeInTheDocument();
      expect(container.querySelector(".bx--snippet")).toHaveClass(
        "bx--snippet--no-copy",
      );
    },
  );

  it.each([
    ...snippetVariants,
    { type: "multi" as const, label: "Copy to clipboard" },
  ])("disables the copy button when disabled ($type)", ({ type, label }) => {
    render(CodeSnippet, { props: { type, disabled: true, code: singleCode } });

    expect(screen.getByRole("button", { name: label })).toBeDisabled();
  });

  it.each([
    { type: "inline" as const, expectedClass: "bx--snippet--inline" },
    { type: "single" as const, expectedClass: "bx--copy-btn" },
    { type: "multi" as const, expectedClass: "bx--copy-btn" },
  ])("binds copyRef to the copy button ($type)", ({ type, expectedClass }) => {
    const { component } = render(CodeSnippetCopyRef, {
      props: { type },
    });

    expect(component.copyRef).toBeInstanceOf(HTMLButtonElement);
    assert(component.copyRef instanceof HTMLButtonElement);
    expect(component.copyRef).toHaveClass(expectedClass);
  });

  it("uses custom codeLabel for container aria-label", () => {
    const { container } = render(CodeSnippet, {
      props: {
        type: "multi",
        code: "test",
        codeLabel: "Install command",
      },
    });
    const snippet = container.querySelector(".bx--snippet-container");
    expect(snippet).toHaveAttribute("aria-label", "Install command");
  });

  it.each(["single", "multi"] as const)(
    "labels only the container, not the root, with a rest aria-label (%s)",
    (type) => {
      const { container } = render(CodeSnippet, {
        props: { type, code: "test", "aria-label": "Custom label" },
      });
      expect(container.querySelector(".bx--snippet")).not.toHaveAttribute(
        "aria-label",
      );
      expect(container.querySelector(".bx--snippet-container")).toHaveAttribute(
        "aria-label",
        "Custom label",
      );
      expect(screen.getAllByLabelText("Custom label")).toHaveLength(1);
    },
  );

  it("keeps an empty rest aria-label off the root", () => {
    const { container } = render(CodeSnippet, {
      props: { type: "single", code: "test", "aria-label": "" },
    });
    expect(container.querySelector(".bx--snippet")).not.toHaveAttribute(
      "aria-label",
    );
    expect(container.querySelector(".bx--snippet-container")).toHaveAttribute(
      "aria-label",
      "",
    );
  });

  it("copyLabel does not affect container aria-label", () => {
    const { container } = render(CodeSnippet, {
      props: {
        type: "single",
        code: "test",
        copyLabel: "Duplicate snippet",
      },
    });
    const snippet = container.querySelector(".bx--snippet-container");
    expect(snippet).toHaveAttribute("aria-label", "Code snippet");
  });

  it("shares one ResizeObserver across multi-line snippets", async () => {
    const observer = stubResizeObserver();
    try {
      const code = Array.from({ length: 20 }, (_, i) => `line ${i}`).join("\n");
      for (let i = 0; i < 3; i++) {
        render(CodeSnippet, { props: { type: "multi", code } });
      }
      await waitFor(() => expect(observer.created).toBe(1));
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("measures the height once when content and container resize together", async () => {
    const { targets, deliver } = stubResizeObserver();
    const getComputedStyle = vi.spyOn(window, "getComputedStyle");
    try {
      const code = Array.from({ length: 20 }, (_, i) => `line ${i}`).join("\n");
      render(CodeSnippet, { props: { type: "multi", code } });
      await waitFor(() => expect(targets.size).toBe(2));

      getComputedStyle.mockClear();
      deliver([...targets].map((target) => ({ target })));
      // One measurement: the code's own style is read once.
      const reads = getComputedStyle.mock.calls.filter(
        ([element]) => element instanceof HTMLPreElement,
      );
      expect(reads).toHaveLength(1);
    } finally {
      getComputedStyle.mockRestore();
      vi.unstubAllGlobals();
    }
  });
});

describe("CodeSnippet rows", () => {
  const lines = (count: number) =>
    Array.from({ length: count }, (_, i) => `line ${i}`).join("\n");

  it.each([false, true])(
    "decides the expand control from the line count until it's measured (wrapText: %s)",
    (wrapText) => {
      // jsdom lays out nothing, so the snippet is never measured here. Wrapping
      // only adds rows, so more lines than the cap overflow either way.
      render(CodeSnippet, {
        props: { type: "multi", code: lines(16), wrapText },
      });
      expect(screen.getByText("Show more")).toBeInTheDocument();
    },
  );

  it("leaves the expand control out when the code fits, or may wrap", () => {
    render(CodeSnippet, { props: { type: "multi", code: `${lines(15)}\n` } });
    render(CodeSnippet, {
      props: { type: "multi", code: lines(3), wrapText: true },
    });
    expect(screen.queryByText("Show more")).not.toBeInTheDocument();
  });

  it("measures rows in rem, at the reader's font size", async () => {
    const nativeGetComputedStyle = window.getComputedStyle;
    const style = vi
      .spyOn(window, "getComputedStyle")
      .mockImplementation((element) =>
        element.tagName === "PRE"
          ? ({
              paddingTop: "0px",
              paddingBottom: "24px",
            } as CSSStyleDeclaration)
          : element === document.documentElement
            ? ({ fontSize: "20px" } as CSSStyleDeclaration)
            : nativeGetComputedStyle(element),
      );
    // 14 rows of 20 px: under the 15-row cap of 300 px, though over 240.
    const rect = mockSnippetOverflowHeight(24 + 20 * 14);
    try {
      render(CodeSnippet, { props: { type: "multi", code: lines(14) } });
      await waitForSnippetMeasurement();
      await tick();
      expect(screen.queryByText("Show more")).not.toBeInTheDocument();
    } finally {
      rect.mockRestore();
      style.mockRestore();
    }
  });
});
