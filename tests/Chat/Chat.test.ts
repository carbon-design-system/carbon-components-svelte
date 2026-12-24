import {
  act,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/svelte";
import { user } from "../utils/user";
import ChatJump from "./Chat.jump.test.svelte";
import ChatPlain from "./Chat.plain.test.svelte";
import Chat from "./Chat.test.svelte";
import ChatTyping from "./Chat.typing.test.svelte";

// What the page's shared live region holds.
const spoken = () =>
  document.querySelector("[data-announcer] [role=status]")?.textContent ?? "";

describe("Chat", () => {
  it("renders a focusable, named log around a list of messages", () => {
    render(Chat);

    const log = screen.getByRole("log", { name: "Conversation with Sam" });
    expect(log).toHaveAttribute("tabindex", "0");
    within(log).getByRole("list");
    expect(screen.getAllByRole("listitem")).toHaveLength(4);
  });

  it("names each message's author, showing it on the first of a group", () => {
    render(Chat);

    expect(
      within(screen.getByTestId("first")).getByText("Sam"),
    ).not.toHaveClass("bx--visually-hidden");
    expect(within(screen.getByTestId("second")).getByText("Sam")).toHaveClass(
      "bx--visually-hidden",
    );
    expect(within(screen.getByTestId("mine")).getByText("You")).toHaveClass(
      "bx--visually-hidden",
    );
    // Only a shown name moves the avatar down to the bubble.
    expect(screen.getByTestId("first")).toHaveClass(
      "bx--chat-message--with-author",
    );
    expect(screen.getByTestId("second")).not.toHaveClass(
      "bx--chat-message--with-author",
    );
    expect(screen.getByTestId("mine")).not.toHaveClass(
      "bx--chat-message--with-author",
    );
  });

  // Screen readers ignore aria-busy, so the log read the reply a chunk at
  // a time.
  it("says when a streamed reply starts and ends, never its text", async () => {
    vi.useFakeTimers();
    try {
      const { rerender } = render(Chat, { streaming: true });
      const message = screen.getByTestId("second");
      const bubble = message.querySelector(".bx--chat-message__bubble");
      expect(message).toHaveAttribute("aria-busy", "true");
      expect(bubble).toHaveAttribute("aria-live", "off");
      // The shared region takes a message once it is 150 ms old.
      await act(() => vi.advanceTimersByTimeAsync(150));
      expect(spoken()).toBe("Response started");

      await rerender({ streaming: false });
      await act(() => vi.advanceTimersByTimeAsync(0));
      expect(spoken()).toBe("Response complete");
      expect(message).not.toHaveAttribute("aria-busy");
      expect(bubble).toHaveAttribute("aria-live", "off");
    } finally {
      vi.useRealTimers();
    }
  });

  it("shows the avatar on the first of a run and leaves it out after", () => {
    render(Chat);

    expect(screen.getByTestId("avatar-1")).toBeInTheDocument();
    expect(screen.queryByTestId("avatar-2")).toBeNull();
    expect(screen.getByTestId("second")).toHaveClass(
      "bx--chat-message--continued",
    );
  });

  it("aligns my messages to the end and renders the meta line", () => {
    render(Chat);

    const mine = screen.getByTestId("mine");
    expect(mine).toHaveClass("bx--chat-message--me");
    expect(mine.querySelector(".bx--chat-message__avatar")).toBeNull();
    expect(screen.getByText("9:41").parentElement).toHaveClass(
      "bx--chat-message__meta",
    );
  });

  it("announces a typing indicator as a status", () => {
    render(Chat, { typing: true });

    expect(screen.getByRole("status")).toHaveTextContent("Sam is typing");
  });

  it("renders the actions slot beside the bubble", () => {
    render(ChatTyping);

    expect(
      screen
        .getByRole("button", { name: "Reply" })
        .closest(".bx--chat-message__actions"),
    ).not.toBeNull();
  });

  it.each([
    ["actions", () => screen.queryByRole("button", { name: "Reply" })],
    ["attachments", () => screen.queryByRole("img", { name: "Receipt" })],
    ["meta", () => screen.queryByText("9:41")],
    ["status", () => screen.queryByText("Sent")],
  ])("hides %s while typing", async (_, query) => {
    const { rerender } = render(ChatTyping);
    expect(query()).not.toBeNull();

    await rerender({ typing: true });

    expect(query()).toBeNull();
  });

  it("puts attachments under the bubble, not inside it", () => {
    render(Chat);

    const image = screen.getByRole("img", { name: "Receipt" });
    expect(image.closest(".bx--chat-message__bubble")).toBeNull();
    expect(image.closest(".bx--chat-message__attachments")).not.toBeNull();
  });

  it("shows the delivery status, and a Retry button when it failed", async () => {
    const { component, rerender } = render(Chat, { status: "read" });
    expect(screen.getByText("Read")).toBeInTheDocument();

    await rerender({ status: "failed" });
    expect(screen.getByText("Not sent")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Retry" }));

    expect(component.retries).toBe(1);
  });

  it("puts the name, the label and the meta of a plain message above its text, and its status under it", () => {
    render(ChatPlain);

    expect(screen.getByTestId("answer")).toHaveTextContent(
      /^Assistant\s*AI\s*Granite 4\s*Two nodes ran out of memory\.\s*Sent\s*Copy$/,
    );
  });

  it("keeps the name of a plain message for screen readers when it isn't shown", () => {
    render(ChatPlain, { showAuthor: false });

    expect(screen.getByText("Assistant")).toHaveClass("bx--visually-hidden");
    expect(screen.getByTestId("answer")).toHaveTextContent(/^Assistant\s*AI/);
  });

  it("lets the reader continue an answer they stopped", async () => {
    const { component } = render(Chat, { status: "stopped" });
    expect(screen.getByText("Stopped")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Retry" }));

    expect(component.retries).toBe(1);
  });

  it("dispatches jump, unless the log has no button", async () => {
    const jump = vi.fn();
    const { rerender } = render(ChatJump, { jump });
    const log = screen.getByRole("log");
    Object.defineProperties(log, {
      scrollHeight: { value: 1000 },
      clientHeight: { value: 200 },
    });
    // Reading back: the log was at 500 and is at 100.
    log.scrollTop = 500;
    await fireEvent.scroll(log);
    log.scrollTop = 100;
    await fireEvent.scroll(log);

    await user.click(screen.getByRole("button", { name: "Jump to latest" }));
    expect(jump).toHaveBeenCalledTimes(1);
    expect(log).toHaveFocus();

    await rerender({ jump, jumpText: "" });
    log.scrollTop = 100;
    await fireEvent.scroll(log);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("shows a footer once there is something to act on", () => {
    render(ChatPlain, { typing: true });

    expect(screen.queryByRole("button", { name: "Copy" })).toBeNull();
  });
});
