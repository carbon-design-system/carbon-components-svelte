import { render, screen } from "@testing-library/svelte";
import { userEvent } from "@testing-library/user-event";
import ChatApproval from "./ChatApproval.test.svelte";

const user = userEvent.setup({
  advanceTimers: (ms) => vi.advanceTimersByTime(ms),
});
const allow = () => screen.getByRole("button", { name: "Raise it" });
const deny = () => screen.getByRole("button", { name: "Leave it" });
const question = () =>
  screen.queryByRole("group", { name: "Raise the limit?" });
/** The line that takes the place of the question; the announcer has its text too. */
const line = () => document.querySelector(".bx--chat-approval__line");
/** Long enough for a press to count. */
const wait = () => vi.advanceTimersByTime(500);

describe("ChatApproval", () => {
  beforeEach(() => {
    vi.useFakeTimers({
      toFake: ["setTimeout", "clearTimeout", "Date", "performance"],
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("keeps the focus where it is, and a press in the first 500ms doesn't count", async () => {
    const onAllow = vi.fn();
    const onDeny = vi.fn();
    render(ChatApproval, { props: { onAllow, onDeny } });
    expect(document.body).toHaveFocus();
    vi.advanceTimersByTime(400);
    await user.click(allow());
    await user.click(deny());
    expect(question()).toBeInTheDocument();

    vi.advanceTimersByTime(100);
    await user.click(allow());
    expect(onAllow).toHaveBeenCalledExactlyOnceWith({ remember: false });
    expect(onDeny).not.toHaveBeenCalled();
    expect(question()).not.toBeInTheDocument();
  });

  it("goes from the question to the line that stays, with the focus", async () => {
    const { rerender } = render(ChatApproval);
    wait();
    await user.click(allow());
    const before = line();
    expect(before).toHaveTextContent("Raising it");
    expect(before).toHaveFocus();

    await rerender({ status: "done" });
    expect(before).toHaveTextContent("The limit is 12 GiB.");
    expect(before).toHaveFocus();

    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(question()).toHaveFocus();
  });

  it("leaves the focus alone when the status changes from outside", async () => {
    const { rerender } = render(ChatApproval);
    screen.getByRole("textbox", { name: "Message" }).focus();
    await rerender({ status: "expired" });
    expect(line()).toHaveTextContent("No answer came in time.");
    expect(screen.getByRole("textbox", { name: "Message" })).toHaveFocus();
  });

  it("takes the status that a handler sets at once", async () => {
    render(ChatApproval, { props: { atOnce: true } });
    wait();
    await user.click(allow());
    expect(line()).toHaveTextContent("The limit is 12 GiB.");
  });

  it("says no", async () => {
    const onDeny = vi.fn();
    render(ChatApproval, { props: { onDeny } });
    wait();
    await user.click(deny());
    expect(onDeny).toHaveBeenCalledOnce();
    expect(line()).toHaveTextContent("You said no. Nothing changed.");
  });

  it("works only once the phrase is typed, each time it asks", async () => {
    render(ChatApproval, {
      props: { danger: true, confirmationPhrase: "logs-2025", atOnce: true },
    });
    wait();
    expect(allow()).toBeDisabled();
    const field = () =>
      screen.getByRole("textbox", { name: "Type logs-2025 to confirm" });
    await user.type(field(), "logs-2025");
    await user.click(allow());

    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(field()).toHaveValue("");
    expect(allow()).toBeDisabled();
  });

  it.each([
    [false, true],
    [true, false],
  ])("remembers the answer, danger %s", async (danger, remember) => {
    const onAllow = vi.fn();
    render(ChatApproval, {
      props: { danger, rememberText: "Don't ask again", onAllow },
    });
    wait();
    const checkbox = screen.queryByRole("checkbox", {
      name: "Don't ask again",
    });
    if (checkbox) await user.click(checkbox);
    await user.click(allow());
    expect(onAllow).toHaveBeenCalledExactlyOnceWith({ remember });
  });

  it("announces the question, but not an answer from before", async () => {
    const { unmount } = render(ChatApproval);
    await vi.advanceTimersByTimeAsync(1000);
    expect(
      document.querySelector("[data-announcer] [role=status]"),
    ).toHaveTextContent("Raise the limit?");
    unmount();
    await vi.advanceTimersByTimeAsync(20_000);

    render(ChatApproval, { props: { status: "done" } });
    await vi.advanceTimersByTimeAsync(1000);
    expect(
      document.querySelector("[data-announcer] [role=status]")?.textContent,
    ).toBe("");
  });
});
