import { render, screen, within } from "@testing-library/svelte";
import { userEvent } from "@testing-library/user-event";
import ChatTask from "./ChatTask.test.svelte";

const progress = () => screen.getByRole("progressbar", { name: "Task" });
const spoken = () =>
  screen.queryAllByRole("status").map((region) => region.textContent?.trim());

describe("ChatTask", () => {
  it("opens the plan, with the current step marked", async () => {
    const user = userEvent.setup();
    render(ChatTask);
    const line = screen.getByRole("button", { name: "Restart the pods" });
    expect(line).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Stop after this node" }),
    ).not.toBeInTheDocument();

    await user.click(line);
    expect(line).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByTestId("open")).toHaveTextContent("true");
    const [done, current, next] = within(
      screen.getByRole("list", { name: "Task" }),
    ).getAllByRole("listitem");
    expect(done).toHaveTextContent(/Raise the limit\s*Done/);
    expect(current).toHaveAttribute("aria-current", "step");
    expect(current).toHaveTextContent(/Restart the pods\s*Node 6 of 10/);
    expect(next).toHaveTextContent(/Watch the memory\s*Not started/);
    expect(
      screen.getByRole("button", { name: "Stop after this node" }),
    ).toBeInTheDocument();
  });

  it("has no current step once it is finished", () => {
    render(ChatTask, { props: { open: true, status: "finished" } });
    expect(screen.getByRole("button", { name: "All done" })).toBeVisible();
    const items = screen.getAllByRole("listitem");
    for (const item of items) {
      expect(item).toHaveTextContent(/Done/);
      expect(item).not.toHaveAttribute("aria-current");
    }
    expect(progress()).toHaveAttribute("aria-valuenow", "100");
  });

  it("only has a value when it is known, and keeps it in range", async () => {
    const { rerender } = render(ChatTask);
    expect(progress()).not.toHaveAttribute("aria-valuenow");
    await rerender({ value: 0.524 });
    expect(progress()).toHaveAttribute("aria-valuenow", "52");
    await rerender({ value: 1.2 });
    expect(progress()).toHaveAttribute("aria-valuenow", "100");
  });

  it("announces that it waits, stopped or finished, and no step in between", async () => {
    vi.useFakeTimers();
    try {
      const { rerender } = render(ChatTask, { props: { status: "waiting" } });
      const settle = () => vi.advanceTimersByTime(1000);
      settle();
      expect(spoken().filter(Boolean)).toEqual([]);

      await rerender({ status: "active", currentIndex: 2 });
      settle();
      expect(spoken().filter(Boolean)).toEqual([]);

      await rerender({ status: "waiting" });
      settle();
      expect(spoken()).toContain("Needs you: Watch the memory");

      await rerender({ status: "error" });
      settle();
      expect(spoken()).toContain("Stopped: Watch the memory");

      await rerender({ status: "finished" });
      settle();
      expect(spoken()).toContain("All done");
    } finally {
      vi.useRealTimers();
    }
  });
});
