import { render, screen } from "@testing-library/svelte";
import { tick } from "svelte";
import { user } from "../utils/user";
import ProgressIndicatorFlush from "./ProgressIndicatorFlush.test.svelte";

const step = (name: RegExp) => screen.getByRole("button", { name });
const open = () =>
  screen
    .getAllByRole("button")
    .filter((button) => button.getAttribute("aria-pressed") === "true")
    .map((button) => button.closest("li")?.id);

describe("ProgressIndicator flush", () => {
  it("opens the current step, and follows it", async () => {
    const { rerender } = render(ProgressIndicatorFlush);
    await tick();
    expect(open()).toEqual(["pods"]);

    await rerender({
      currentIndex: 3,
      steps: [
        { id: "build", complete: true },
        { id: "tests", complete: true },
        { id: "pods", complete: true },
        { id: "all" },
      ],
    });
    expect(open()).toEqual(["all"]);
  });

  it("opens an earlier step on click and leaves the current one", async () => {
    const onShow = vi.fn();
    const onChange = vi.fn();
    render(ProgressIndicatorFlush, { props: { onShow, onChange } });
    await tick();

    await user.click(step(/tests/));

    expect(open()).toEqual(["tests"]);
    expect(step(/pods/)).toHaveAttribute("aria-current", "step");
    expect(screen.getByRole("status")).toHaveTextContent("2 tests");
    expect(onShow.mock.calls).toEqual([[{ id: "tests", index: 1 }]]);
    expect(onChange).not.toHaveBeenCalled();

    // Already open.
    await user.click(step(/tests/));
    expect(onShow).toHaveBeenCalledTimes(1);

    await user.click(step(/pods/));
    expect(open()).toEqual(["pods"]);
  });

  it("can't open or focus a step that hasn't started", async () => {
    render(ProgressIndicatorFlush, {
      props: {
        steps: [
          { id: "build", complete: true },
          { id: "tests", invalid: true },
          { id: "pods" },
          { id: "all" },
        ],
      },
    });
    await tick();

    expect(step(/all/)).toBeDisabled();
    expect(step(/all/)).not.toHaveAttribute("aria-pressed");

    // A failed step has something to open.
    await user.click(step(/tests/));
    expect(open()).toEqual(["tests"]);

    await user.keyboard("{End}");
    expect(step(/pods/)).toHaveFocus();
  });

  it("keeps the open step with `preventChangeOnClick`", async () => {
    render(ProgressIndicatorFlush, { props: { preventChangeOnClick: true } });
    await tick();

    await user.click(step(/tests/));

    expect(open()).toEqual(["pods"]);
  });
});
