import { render, screen, within } from "@testing-library/svelte";
import { user } from "../utils/user";
import ChatSteps from "./ChatSteps.test.svelte";

const five = [
  { id: "events", text: "Read the events", duration: 1400 },
  {
    id: "memory",
    text: "Read the memory",
    activeText: "Reading the memory",
    duration: 6200,
  },
  { id: "runbook", text: "Read the runbook", duration: 900 },
  {
    id: "changes",
    text: "Look for changes",
    status: "error" as const,
    note: "ServiceNow didn't answer.",
    duration: 10_100,
  },
  { id: "schedule", text: "Compare the schedule", duration: 2300 },
];
const logs = (count: number, start = 1) =>
  Array.from({ length: count }, (_, index) => ({
    id: `log-${start + index}`,
    text: `Read log ${start + index}`,
    group: "logs",
    duration: 1000,
  }));
const announced = () =>
  document.querySelector('[role="status"]')?.textContent?.trim() ?? "";
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const names = () =>
  screen
    .getAllByRole("button")
    .slice(1)
    .map((item) => item.querySelector(".bx--chat-steps__name")?.textContent)
    .map((text) => text?.trim().replace(/\s+/g, " "));

describe("ChatSteps", () => {
  it("sums up the steps, and names the current one while running", async () => {
    const { rerender } = render(ChatSteps, { running: true });
    expect(button("Starting")).toBeDisabled();

    await rerender({ steps: five.slice(0, 2) });
    expect(button("Reading the memory")).toBeEnabled();

    await rerender({ steps: five, running: false });
    expect(button("5 steps in 21 s, 1 failed")).toBeInTheDocument();

    await rerender({ steps: [{ id: "1", text: "Read" }] });
    expect(button("1 step")).toBeInTheDocument();
  });

  it("writes a duration of about a minute as a minute", async () => {
    const { rerender } = render(ChatSteps, {
      steps: [{ id: "1", text: "Read", duration: 59_600 }],
    });
    expect(button("1 step in 1 min 0 s")).toBeInTheDocument();

    await rerender({ steps: [{ id: "1", text: "Read", duration: 200 }] });
    expect(button("1 step in < 1 s")).toBeInTheDocument();
  });

  it("opens to the steps, and a step to the slot", async () => {
    render(ChatSteps, { steps: five, details: true });

    await user.click(button(/^5 steps/));
    expect(screen.getAllByRole("listitem")).toHaveLength(5);

    const failed = button(/^Failed: Look for changes/);
    await user.click(failed);
    expect(failed).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("Output of changes")).toBeInTheDocument();
  });

  it("has steps that don't open without the slot", () => {
    render(ChatSteps, { steps: five, open: true });

    expect(screen.getAllByRole("listitem")).toHaveLength(5);
    expect(screen.getAllByRole("button")).toHaveLength(1);
  });

  it("puts more than three in a row into a group, but not one that failed", () => {
    render(ChatSteps, {
      details: true,
      open: true,
      steps: [
        ...logs(4),
        { ...logs(1, 5)[0], status: "error" as const },
        ...logs(3, 6),
      ],
    });

    expect(names()).toEqual([
      "Read 4 logs",
      "Failed: Read log 5",
      "Read log 6",
      "Read log 7",
      "Read log 8",
    ]);
  });

  const members = () =>
    within(screen.getAllByRole("list")[1])
      .getAllByRole("listitem")
      .map((item) => item.textContent?.trim().replace(/\s+/g, " "));

  it("lists a group by name, and only times of 2 seconds or more", async () => {
    const [first, second, third, fourth] = logs(4);
    render(ChatSteps, {
      open: true,
      steps: [
        { ...first, name: "worker-01" },
        { ...second, name: "worker-02", duration: 1999 },
        { ...third, name: "worker-03", duration: 2000 },
        fourth,
      ],
    });

    await user.click(button(/^Read 4 logs/));

    expect(members()).toEqual([
      "worker-01",
      "worker-02",
      "worker-03 2 s",
      "Read log 4",
    ]);
  });

  it("starts a long group with five, and moves focus to the sixth", async () => {
    render(ChatSteps, { steps: logs(12), open: true });
    await user.click(button(/^Read 12 logs/));
    expect(members()).toEqual([
      ...logs(5).map((step) => step.text),
      "Show 7 more",
    ]);

    await user.click(button("Show 7 more"));

    expect(members()).toEqual(logs(12).map((step) => step.text));
    expect(document.activeElement).toHaveTextContent("Read log 6");
  });

  it("shows six at once, where the button would save no room", async () => {
    render(ChatSteps, { steps: logs(6), open: true });
    await user.click(button(/^Read 6 logs/));
    expect(members()).toHaveLength(6);
  });

  it("doesn't fold away a step that is being read", async () => {
    const { rerender } = render(ChatSteps, {
      details: true,
      open: true,
      running: true,
      steps: logs(3),
    });
    await user.click(button(/^Read log 1/));

    await rerender({ steps: logs(7) });

    expect(screen.getByText("Output of log-1")).toBeInTheDocument();
    expect(names()).toEqual(["Read log 1", "Read 5 logs", "Read log 7"]);
  });

  it("moves focus to the line when the focused step joins a group", async () => {
    const { rerender } = render(ChatSteps, {
      details: true,
      open: true,
      running: true,
      steps: logs(3),
    });
    button(/^Read log 2/).focus();

    await rerender({ steps: logs(6) });

    expect(names()).toEqual(["Read 5 logs", "Read log 6"]);
    expect(screen.getAllByRole("button")[0]).toHaveFocus();
  });
});

describe("ChatSteps announcements", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("says the current step at most every 5 seconds, and the summary at once", async () => {
    const { rerender } = render(ChatSteps, {
      running: true,
      steps: five.slice(0, 1),
    });
    await vi.advanceTimersByTimeAsync(500);
    expect(announced()).toBe("Read the events");

    await rerender({ steps: five.slice(0, 2) });
    await vi.advanceTimersByTimeAsync(1000);
    await rerender({ steps: five.slice(0, 3) });
    await vi.advanceTimersByTimeAsync(1000);
    expect(announced()).toBe("Read the events");

    await vi.advanceTimersByTimeAsync(3500);
    expect(announced()).toBe("Read the runbook");

    await rerender({ steps: five, running: false });
    await vi.advanceTimersByTimeAsync(500);
    expect(announced()).toBe("5 steps in 21 s, 1 failed");
  });

  it("says nothing for an answer that was complete from the start", async () => {
    render(ChatSteps, { steps: five });
    await vi.advanceTimersByTimeAsync(6000);
    expect(announced()).toBe("");
  });
});
