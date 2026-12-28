import { render, screen, within } from "@testing-library/svelte";
import { user } from "../../utils/user";
import MessageSequence from "./MessageSequence.test.svelte";

const text = (node: Element) => node.textContent?.replace(/\s+/g, " ").trim();

describe("MessageSequence", () => {
  it("reads each message as a sentence, in order", () => {
    render(MessageSequence);

    const list = screen.getByRole("list", { name: "Sign in" });
    expect(within(list).getAllByRole("listitem").map(text)).toEqual([
      "14:16, Web to Auth: Sign in",
      "14:16, Auth to Database: Find user",
      "14:19, Database to Auth, waiting for an answer: Timeout",
    ]);
  });

  it("writes a time once for the messages of the same minute", () => {
    const { container } = render(MessageSequence, {
      options: { now: Date.UTC(2026, 0, 14, 14, 31) },
    });
    const times = container.querySelectorAll(".bx--viz-sequence__time");
    expect(Array.from(times, text)).toEqual(["14:16", "", "14:19", "14:31"]);
  });

  it("selects with one tab stop and the arrow keys", async () => {
    const onselect = vi.fn();
    render(MessageSequence, {
      onselect,
      selected: 2,
      options: { selectable: true },
    });
    await user.tab();
    expect(screen.getByRole("button", { pressed: true })).toHaveFocus();

    await user.keyboard("{ArrowDown}{Enter}");
    const button = screen.getByRole("button", { name: /Timeout/ });
    expect(button).toHaveFocus();
    expect(button).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByTestId("selected")).toHaveTextContent("3");
    expect(onselect).toHaveBeenCalledTimes(1);
    expect(onselect.mock.calls[0][0]).toMatchObject({ message: { id: 3 } });

    await user.click(button);
    expect(screen.getByTestId("selected")).toHaveTextContent("");
  });

  it("draws heads, signs and texts from slots", () => {
    render(MessageSequence, { slotted: true });

    expect(screen.getByText("db").closest("li")).toHaveTextContent("Database");
    expect(screen.getByText("2")).toBeVisible();
    expect(screen.getByText("3 back")).toBeVisible();
    expect(screen.getByRole("link", { name: "Timeout" })).toBeVisible();
  });

  it("says when there are no messages", () => {
    render(MessageSequence, { messages: [] });
    expect(screen.getByRole("group", { name: "Sign in" })).toHaveTextContent(
      "No data",
    );
  });
});
