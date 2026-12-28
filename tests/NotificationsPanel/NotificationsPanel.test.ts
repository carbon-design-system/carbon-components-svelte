import { render, screen, within } from "@testing-library/svelte";
import NotificationQueue from "carbon-components-svelte/Notification/NotificationQueue.svelte";
import {
  createMessages,
  type MessageData,
} from "carbon-components-svelte/Notification/messages.js";
import NotificationsPanel from "carbon-components-svelte/NotificationsPanel/NotificationsPanel.svelte";
import { tick } from "svelte";
import { get } from "svelte/store";
import { user } from "../utils/user";
import Host from "./NotificationsPanel.host.test.svelte";

const now = Date.UTC(2026, 11, 21, 9);
const list: MessageData[] = [
  {
    id: "backup",
    kind: "error",
    title: "Backup failed",
    needsAction: true,
    action: { label: "Make room" },
    timestamp: now,
  },
  { id: "report", title: "Report is ready", timestamp: now - 1000 },
  { id: "access", title: "You have access", timestamp: now - 2000 },
  {
    id: "old",
    title: "Maintenance is over",
    read: true,
    timestamp: now - 3000,
  },
];

const setup = (props: Record<string, unknown> = {}, data = list) => {
  const messages = createMessages(data);
  const view = render(NotificationsPanel, {
    messages,
    now,
    locale: "en",
    timeZone: "UTC",
    ...props,
  });
  return { messages, ...view };
};

const titles = () =>
  Array.from(
    document.querySelectorAll(".bx--notifications-panel__main bdi"),
    (title) => title.textContent,
  );
const open = (name: RegExp) => screen.getByRole("button", { name });
const choose = async (title: string, item: string) => {
  await user.click(screen.getByRole("button", { name: `Options: ${title}` }));
  await user.click(screen.getByRole("menuitem", { name: item }));
};

describe("NotificationsPanel", () => {
  it("marks a message as read when it is opened, not when the panel is", async () => {
    const { messages } = setup();
    expect(get(messages.unread)).toBe(2);
    await user.click(open(/^New: Report is ready/));
    expect(get(messages.unread)).toBe(1);
    expect(open(/^Report is ready/)).toHaveFocus();
  });

  it("keeps a read message in the red number until it is solved", async () => {
    const { messages } = setup();
    await user.click(open(/^New: Backup failed/));
    expect(get(messages.attention)).toBe(1);
    messages.resolve("backup", { by: "Lena Vogt" });
    await tick();
    expect(screen.getByText("Solved by Lena Vogt")).toBeInTheDocument();
    expect(screen.queryByText("Needs attention")).not.toBeInTheDocument();
  });

  it("runs the action and marks its message as read", async () => {
    const onClick = vi.fn();
    const { messages } = setup({}, [
      { ...list[0], action: { label: "Make room", onClick } },
    ]);
    await user.click(screen.getByRole("button", { name: "Make room" }));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(get(messages)[0].read).toBe(true);
  });

  it("marks one as unread again, and all as read", async () => {
    const { messages } = setup();
    await choose("Maintenance is over", "Mark as unread");
    expect(get(messages.unread)).toBe(3);

    await user.click(screen.getByRole("button", { name: "Mark all as read" }));
    expect(get(messages.unread)).toBe(0);
    expect(
      screen.queryByRole("button", { name: "Mark all as read" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2 })).toHaveFocus();
  });

  it("moves the focus to the next message after Remove, and back after Undo", async () => {
    setup();
    await choose("Report is ready", "Remove");
    expect(titles()).toEqual([
      "Backup failed",
      "You have access",
      "Maintenance is over",
    ]);
    expect(open(/^New: You have access/)).toHaveFocus();

    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(titles()).toHaveLength(4);
    expect(open(/^New: Report is ready/)).toHaveFocus();
    expect(
      screen.queryByRole("button", { name: "Undo" }),
    ).not.toBeInTheDocument();
  });

  it("moves the focus to the next message when Undo takes one away", async () => {
    const { messages } = setup();
    messages.undoable({
      title: "Deleted: Sales",
      timestamp: now - 1500,
      commit: () => {},
      undo: () => {},
    });
    await tick();
    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(titles()).not.toContain("Deleted: Sales");
    expect(open(/^New: You have access/)).toHaveFocus();
  });

  it("removes with Delete, up to the last message", async () => {
    setup({}, list.slice(1, 3));
    open(/^New: You have access/).focus();
    await user.keyboard("{Control>}{Delete}{/Control}");
    expect(titles()).toHaveLength(2);
    await user.keyboard("{Delete}");
    expect(open(/^New: Report is ready/)).toHaveFocus();
    await user.keyboard("{Backspace}");
    expect(screen.getByText("Nothing new")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2 })).toHaveFocus();
  });

  it("offers the settings only with a text for them", async () => {
    const onSettings = vi.fn();
    const { rerender } = render(Host, {
      messages: createMessages(list),
      onClose: vi.fn(),
      onSettings,
    });
    await user.click(
      screen.getByRole("button", { name: "Options: Report is ready" }),
    );
    expect(screen.getAllByRole("menuitem")).toHaveLength(2);
    await user.keyboard("{Escape}");

    await rerender({ settingsText: "Notification settings" });
    await choose("Report is ready", "Change what I get");
    await user.click(
      screen.getByRole("button", { name: "Notification settings" }),
    );
    expect(onSettings.mock.calls).toEqual([["report"], [undefined]]);
  });

  it("shows the first messages, and a link to all of them", () => {
    setup({ maxMessages: 2, viewAllText: "All", viewAllHref: "#all" });
    expect(titles()).toEqual(["Backup failed", "Report is ready"]);
    expect(screen.getByRole("link", { name: "All" })).toHaveAttribute(
      "href",
      "#all",
    );
  });

  it("keeps an urgent message in view, and moves nothing while it is open", async () => {
    const task = (title: string, minutes: number, priority?: number) => ({
      title,
      needsAction: true,
      priority,
      timestamp: now + minutes * 60_000,
    });
    const { messages, unmount } = setup(
      { maxMessages: 2, viewAllText: "All" },
      [task("Screens", 0, 1), task("Logo", 5), task("Font", 12)],
    );
    expect(titles()).toEqual(["Screens", "Font"]);
    unmount();

    render(NotificationsPanel, { messages });
    messages.add(task("Mail", 20));
    messages.add(task("Fire", 30, 2));
    await tick();
    expect(titles()).toEqual(["Fire", "Mail", "Screens", "Font", "Logo"]);
  });

  it("orders by priority when the messages come after the panel", async () => {
    const { messages } = setup({}, []);
    messages.set([
      { title: "Later", needsAction: true, timestamp: now },
      {
        title: "Urgent",
        needsAction: true,
        priority: 1,
        timestamp: now - 1000,
      },
    ]);
    await tick();
    expect(titles()).toEqual(["Urgent", "Later"]);
  });

  it("shows all messages when there is no other place for them", () => {
    setup({ maxMessages: 2 });
    expect(titles()).toHaveLength(4);
  });

  it("shows the names behind a message", async () => {
    setup({}, [{ title: "2 snapshots created", items: ["orders", "search"] }]);
    const more = screen.getByRole("button", { name: "Show all 2" });
    expect(screen.queryByText("orders")).not.toBeInTheDocument();
    await user.click(more);
    expect(more).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("orders")).toBeInTheDocument();
  });
});

describe("NotificationsPanel with a queue", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("takes the place of the toasts while it is open", async () => {
    const messages = createMessages();
    render(NotificationQueue, { messages });
    messages.add({ title: "Before" });
    await tick();
    expect(document.querySelectorAll(".bx--toast-notification")).toHaveLength(
      1,
    );

    const { unmount } = render(NotificationsPanel, { messages });
    await tick();
    messages.add({ title: "First" });
    messages.add({ title: "Second" });
    await tick();
    expect(document.querySelectorAll(".bx--toast-notification")).toHaveLength(
      0,
    );
    expect(titles()).toHaveLength(3);
    await vi.advanceTimersByTimeAsync(2000);
    expect(
      Array.from(
        document.querySelectorAll('[aria-live="polite"]'),
        (region) => region.textContent,
      ).join(" "),
    ).toContain("2 new notifications");

    unmount();
    messages.add({ title: "After" });
    await tick();
    expect(document.querySelectorAll(".bx--toast-notification")).toHaveLength(
      1,
    );
  });
});

describe("NotificationsPanel in HeaderAction", () => {
  const host = (props: Record<string, unknown> = {}) => {
    const onClose = vi.fn();
    const messages = createMessages([{ title: "Report", href: "#report" }]);
    render(Host, { messages, onClose, ...props });
    return { messages, onClose };
  };

  it("adds no second region, and closes when a link leads away", async () => {
    const { messages, onClose } = host();
    const region = screen.getByRole("region");
    expect(within(region).getByRole("heading", { level: 2 })).toHaveTextContent(
      "Notifications",
    );
    await user.click(screen.getByRole("link", { name: /Report/ }));
    expect(onClose).toHaveBeenCalledWith("select");
    expect(get(messages)[0].read).toBe(true);
  });

  it("stays open and unread when the event is prevented", async () => {
    const { messages, onClose } = host({ prevent: true });
    await user.click(screen.getByRole("link", { name: /Report/ }));
    expect(onClose).not.toHaveBeenCalled();
    expect(get(messages)[0].read).toBe(false);
  });
});
