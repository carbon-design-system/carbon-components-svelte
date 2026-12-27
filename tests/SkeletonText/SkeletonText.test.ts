import { render, screen } from "@testing-library/svelte";
import { expectMouseEvents, mouseHandlers } from "../utils/mouse-events";
import SkeletonText from "./SkeletonText.test.svelte";

describe("SkeletonText", () => {
  it("should render with default props", () => {
    render(SkeletonText);
    const element = screen.getByRole("paragraph", { hidden: true });
    expect(element).toHaveAttribute("class", "bx--skeleton__text");
    expect(element).toHaveStyle({ width: "100%" });
  });

  it.each([
    ["default", {}, 3],
    ["custom", { lines: 8 }, 8],
  ])("should render paragraph with %s line count", (_, props, count) => {
    render(SkeletonText, { props: { paragraph: true, ...props } });

    const elements = screen.getAllByRole("paragraph", { hidden: true });
    expect(elements).toHaveLength(count);
    for (const element of elements) {
      expect(element).toHaveClass("bx--skeleton__text");
    }
  });

  it("should render with custom width", () => {
    render(SkeletonText, { props: { width: "50%" } });

    const element = screen.getByRole("paragraph", { hidden: true });
    expect(element).toHaveStyle({ width: "50%" });
  });

  it.each([
    ["200px", ["198px", "136px", "168px"]],
    ["50px", ["49px", "7px", "28px"]],
    ["50%", ["calc(50% - 73px)", "calc(50% - 11px)", "calc(50% - 43px)"]],
  ])("should shorten each paragraph line of width %s", (width, expected) => {
    render(SkeletonText, { props: { paragraph: true, width } });

    const elements = screen.getAllByRole("paragraph", { hidden: true });
    expect(elements.map((element) => element.style.width)).toEqual(expected);
  });

  it("should remove the bottom margin of only the last paragraph line with `noMargin`", () => {
    render(SkeletonText, { props: { paragraph: true, noMargin: true } });

    const elements = screen.getAllByRole("paragraph", { hidden: true });
    expect(
      elements.map((el) =>
        el.classList.contains("bx--skeleton__text--no-margin"),
      ),
    ).toEqual([false, false, true]);
  });

  it("should hide text lines from assistive technology", () => {
    render(SkeletonText);

    const element = screen.getByRole("paragraph", { hidden: true });
    expect(element).toHaveAttribute("aria-hidden", "true");
  });

  it("should hide the paragraph variant container from assistive technology", () => {
    render(SkeletonText, { props: { paragraph: true } });

    const container = screen.getAllByRole("paragraph", { hidden: true })[0]
      .parentElement;
    expect(container).toHaveAttribute("aria-hidden", "true");
  });

  it("should handle mouse events", async () => {
    const handlers = mouseHandlers();
    render(SkeletonText, { props: handlers });

    const element = screen.getByRole("paragraph", { hidden: true });

    await expectMouseEvents(element, handlers);
  });

  it("should handle paragraph mouse events", async () => {
    const handlers = mouseHandlers();
    render(SkeletonText, { props: { ...handlers, paragraph: true } });

    const container = screen.getAllByRole("paragraph", { hidden: true })[0]
      .parentElement;
    assert(container);

    await expectMouseEvents(container, handlers);
  });

  it("should put the AI class on every paragraph line", () => {
    render(SkeletonText, { props: { ai: true, paragraph: true } });

    const elements = screen.getAllByRole("paragraph", { hidden: true });
    expect(elements).toHaveLength(3);
    for (const element of elements) {
      expect(element).toHaveClass(
        "bx--skeleton__text",
        "bx--skeleton__text--ai",
      );
    }
    expect(elements[0].parentElement).not.toHaveAttribute("class");
  });
});
