import { fireEvent, render, screen, within } from "@testing-library/svelte";
import type NotificationQueueComponent from "carbon-components-svelte/Notification/NotificationQueue.svelte";
import { type ComponentProps, tick } from "svelte";
import { NOTIFICATION_QUEUE_COLLAPSE_MS } from "../../src/constants/timing.js";
import { expectInlineStyle } from "../utils/inline-style";
import { user } from "../utils/user";
import NotificationQueueTest from "./NotificationQueue.test.svelte";

function renderQueue(props?: ComponentProps<NotificationQueueTest>) {
  const { component } = render(NotificationQueueTest, { props });
  assert(component.queue);
  return component.queue;
}

const getToasts = () =>
  Array.from(document.querySelectorAll<HTMLElement>(".bx--toast-notification"));
const getToast = () => {
  const [toast, ...others] = getToasts();
  assert(toast && others.length === 0);
  return toast;
};
const getTitles = () =>
  Array.from(
    document.querySelectorAll(".bx--toast-notification__title"),
    (node) => node.textContent,
  );
const getRegion = () => screen.getByRole("region", { name: "Notifications" });

function closeButton(title: string) {
  const toast = screen
    .getByText(title)
    .closest<HTMLElement>(".bx--toast-notification");
  assert(toast);
  return within(toast).getByRole("button", { name: "Close notification" });
}

function focusOutside() {
  const before = document.createElement("button");
  document.body.append(before);
  onTestFinished(() => before.remove());
  before.focus();
  return before;
}

const clearOfPanel = (side: "left" | "right") =>
  `calc(var(--ccs-panel-offset-${side}, 0px) + 1rem)`;
const betweenPanels =
  "calc(50% + (var(--ccs-panel-offset-left, 0px) - var(--ccs-panel-offset-right, 0px)) / 2)";
const shellTop = "calc(var(--ccs-shell-offset, 0px) + 3rem)";

describe("NotificationQueue", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("should generate unique ids when id is not provided", async () => {
    const queue = renderQueue();

    const id1 = queue.add({
      kind: "info",
      title: "Notification 1",
    });
    await tick();

    const id2 = queue.add({
      kind: "info",
      title: "Notification 2",
    });
    await tick();

    expect(id1).not.toBe(id2);
    expect(id1).toMatch(/^notification-\d+$/);
    expect(id2).toMatch(/^notification-\d+$/);
  });

  it("should not put the queue id on the toast element", async () => {
    const queue = renderQueue();

    queue.add({ id: "save", title: "Saved" });
    await tick();

    expect(getToast()).not.toHaveAttribute("id");
  });

  it("should deduplicate notifications by id", async () => {
    const queue = renderQueue();

    const id = queue.add({
      id: "duplicate-id",
      kind: "error",
      title: "First notification",
    });

    const id2 = queue.add({
      id: "duplicate-id",
      kind: "error",
      title: "Second notification",
    });
    await tick();

    expect(id).toBe("duplicate-id");
    expect(id2).toBe("duplicate-id");

    const notifications = getToasts();
    expect(notifications).toHaveLength(1);
    expect(screen.getByText("First notification")).toBeInTheDocument();
    expect(screen.queryByText("Second notification")).not.toBeInTheDocument();
  });

  it("should remove a notification by id", async () => {
    const queue = renderQueue();

    const id1 = queue.add({
      kind: "success",
      title: "First notification",
    });
    await tick();

    queue.add({
      kind: "info",
      title: "Second notification",
    });
    await tick();

    expect(screen.getByText("First notification")).toBeInTheDocument();
    expect(screen.getByText("Second notification")).toBeInTheDocument();

    const removed = queue.remove(id1);
    await tick();
    expect(removed).toBe(true);

    expect(screen.queryByText("First notification")).not.toBeInTheDocument();
    expect(screen.getByText("Second notification")).toBeInTheDocument();
  });

  it("should return false when removing non-existent notification", () => {
    const queue = renderQueue();

    const removed = queue.remove("non-existent-id");
    expect(removed).toBe(false);
  });

  it("should merge patch into existing notification on update", async () => {
    const queue = renderQueue();

    const id = queue.add({
      id: "merge",
      kind: "info",
      title: "Title",
      subtitle: "Subtitle",
    });
    await tick();

    expect(getToast()).toHaveClass("bx--toast-notification--info");

    queue.update(id, { kind: "success" });
    await tick();

    expect(getToast()).toHaveClass("bx--toast-notification--success");
    expect(screen.getByText("Title")).toBeInTheDocument();
    expect(screen.getByText("Subtitle")).toBeInTheDocument();
  });

  it("should keep the same toast element when updating it", async () => {
    const queue = renderQueue();

    const id = queue.add({ title: "Uploading" });
    await tick();
    const toast = getToast();

    queue.update(id, { title: "Done" });
    await tick();

    expect(getToast()).toBe(toast);
  });

  it("should not restart the timeout when updating a toast", async () => {
    const queue = renderQueue();

    const id = queue.add({
      title: "Uploading",
      timeout: 1000,
    });
    await tick();

    vi.advanceTimersByTime(400);
    queue.update(id, { title: "Done" });
    await tick();
    vi.advanceTimersByTime(600);
    await tick();

    expect(screen.queryByText("Done")).not.toBeInTheDocument();
  });

  it("closes a toast after the timeout of toastProps", async () => {
    const queue = renderQueue({ toastProps: { timeout: 1000 } });

    queue.add({ title: "Saved" });
    await tick();
    vi.advanceTimersByTime(1000);
    await tick();

    expect(screen.queryByText("Saved")).not.toBeInTheDocument();
  });

  it("keeps a toast that toastProps makes actionable, whatever its timeout", async () => {
    const queue = renderQueue({ toastProps: { actionable: true } });

    queue.add({ title: "Saved", timeout: 1000 });
    await tick();
    vi.advanceTimersByTime(5000);
    await tick();

    expect(screen.getByText("Saved")).toBeInTheDocument();
  });

  it("should ignore id changes on update", async () => {
    const queue = renderQueue();

    const id = queue.add({
      id: "original",
      kind: "info",
      title: "Original",
    });
    await tick();

    const updated = queue.update(id, {
      id: "different",
      title: "Updated",
    });
    await tick();

    expect(updated).toBe(true);
    expect(screen.getByText("Updated")).toBeInTheDocument();

    const removed = queue.remove("original");
    await tick();
    expect(removed).toBe(true);
    expect(screen.queryByText("Updated")).not.toBeInTheDocument();
  });

  it("should return false when updating non-existent notification", () => {
    const queue = renderQueue();

    const updated = queue.update("non-existent-id", {
      title: "New title",
    });
    expect(updated).toBe(false);
  });

  it("should clear all notifications", async () => {
    const queue = renderQueue();

    queue.add({
      kind: "success",
      title: "First notification",
    });
    await tick();

    queue.add({
      kind: "info",
      title: "Second notification",
    });
    await tick();

    expect(screen.getByText("First notification")).toBeInTheDocument();
    expect(screen.getByText("Second notification")).toBeInTheDocument();

    queue.clear();
    await tick();

    expect(screen.queryByText("First notification")).not.toBeInTheDocument();
    expect(screen.queryByText("Second notification")).not.toBeInTheDocument();
  });

  it.each([
    [
      "remove",
      (queue: NotificationQueueComponent, id: string) => queue.remove(id),
    ],
    ["clear", (queue: NotificationQueueComponent) => queue.clear()],
  ] as const)(
    "should return focus when %s unmounts a focused toast",
    async (_, dismiss) => {
      const queue = renderQueue();
      const id = queue.add({ title: "Saved" });
      await tick();
      const before = focusOutside();
      screen.getByRole("button", { name: "Close notification" }).focus();

      dismiss(queue, id);
      await tick();

      expect(before).toHaveFocus();
    },
  );

  it("focuses an actionable toast, removes it on Escape, and returns focus", async () => {
    const queue = renderQueue();
    const before = focusOutside();

    queue.add({
      title: "Upload failed",
      subtitle: "Retry from the files list.",
      actionable: true,
    });
    await tick();
    await tick();

    const dialog = screen.getByRole("alertdialog", { name: "Upload failed" });
    const close = within(dialog).getByRole("button", {
      name: "Close notification",
    });
    expect(close).toHaveFocus();

    await fireEvent.keyDown(close, { key: "Escape" });
    await tick();

    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(before).toHaveFocus();
  });

  it.each(["top-right", "bottom-right"] as const)(
    "should limit notifications to maxNotifications (%s)",
    async (position) => {
      const queue = renderQueue({ position, maxNotifications: 2 });

      queue.add({
        kind: "success",
        title: "First",
      });
      await tick();

      queue.add({
        kind: "info",
        title: "Second",
      });
      await tick();

      queue.add({
        kind: "warning",
        title: "Third",
      });
      await tick();

      expect(screen.queryByText("First")).not.toBeInTheDocument();
      expect(screen.getByText("Second")).toBeInTheDocument();
      expect(screen.getByText("Third")).toBeInTheDocument();
    },
  );

  it.each<{
    position:
      | "top-right"
      | "top-left"
      | "top-center"
      | "bottom-right"
      | "bottom-left"
      | "bottom-end"
      | "bottom-center";
    className: string;
    styles: Record<string, string>;
    absent: string[];
  }>([
    {
      position: "top-right",
      className: "bx--notification-queue--top-right",
      styles: {
        position: "fixed",
        top: shellTop,
        right: clearOfPanel("right"),
        "z-index": "9000",
      },
      absent: ["bottom", "left", "transform"],
    },
    {
      position: "top-left",
      className: "bx--notification-queue--top-left",
      styles: { top: shellTop, left: clearOfPanel("left") },
      absent: ["bottom", "right", "transform"],
    },
    {
      position: "top-center",
      className: "bx--notification-queue--top-center",
      styles: {
        top: shellTop,
        left: betweenPanels,
        transform: "translateX(-50%)",
      },
      absent: ["bottom", "right"],
    },
    {
      position: "bottom-right",
      className: "bx--notification-queue--bottom-right",
      styles: { bottom: "1rem", right: clearOfPanel("right") },
      absent: ["top", "left", "transform"],
    },
    {
      position: "bottom-left",
      className: "bx--notification-queue--bottom-left",
      styles: { bottom: "1rem", left: clearOfPanel("left") },
      absent: ["top", "right", "transform"],
    },
    {
      position: "bottom-end",
      className: "bx--notification-queue--logical",
      styles: {
        bottom: "1rem",
        "inset-inline-end":
          "calc(var(--ccs-notification-queue-end, 0px) + 1rem)",
      },
      absent: ["top", "left", "right", "transform"],
    },
    {
      position: "bottom-center",
      className: "bx--notification-queue--bottom-center",
      styles: {
        bottom: "1rem",
        left: betweenPanels,
        transform: "translateX(-50%)",
      },
      absent: ["top", "right"],
    },
  ])(
    "should position notifications at $position",
    async ({ position, className, styles, absent }) => {
      const queue = renderQueue({ position });

      queue.add({
        kind: "success",
        title: "Test",
      });
      await tick();

      const queueContainer = document.querySelector(".bx--notification-queue");
      expect(queueContainer).toHaveClass("bx--notification-queue", className);
      expectInlineStyle(queueContainer, styles);

      const styleAttr = queueContainer?.getAttribute("style") ?? "";
      for (const property of absent) {
        expect(styleAttr).not.toMatch(new RegExp(`${property}\\s*:`));
      }
    },
  );

  it("should use custom offsets", async () => {
    const queue = renderQueue({
      position: "top-left",
      offsetTop: "5rem",
      offsetLeft: "2rem",
    });

    queue.add({
      kind: "success",
      title: "Test",
    });
    await tick();

    const queueContainer = document.querySelector(".bx--notification-queue");
    expectInlineStyle(queueContainer, { top: "5rem", left: "2rem" });
  });

  it("should use custom z-index", async () => {
    const queue = renderQueue({ zIndex: 10000 });

    queue.add({
      kind: "success",
      title: "Test",
    });
    await tick();

    const queueContainer = document.querySelector('[style*="position: fixed"]');
    expect(queueContainer).toHaveStyle({ "z-index": "10000" });
  });

  it("should only remove the toast whose close button is clicked", async () => {
    vi.useRealTimers();
    const queue = renderQueue({ position: "bottom-right" });

    queue.add({ title: "First" });
    queue.add({ title: "Second" });
    await tick();

    const secondToast = getToasts()[1];
    expect(secondToast).toHaveTextContent("Second");
    await user.click(
      within(secondToast).getByRole("button", { name: "Close notification" }),
    );
    await tick();

    expect(screen.queryByText("Second")).not.toBeInTheDocument();
    expect(screen.getByText("First")).toBeInTheDocument();
  });

  it("should stay paused when the timeout is updated while hovered", async () => {
    const queue = renderQueue();

    const id = queue.add({
      title: "Uploading",
      timeout: 1000,
      pauseOnHover: true,
    });
    await tick();

    await fireEvent.mouseEnter(getToast());
    queue.update(id, { timeout: 2000 });
    await tick();
    vi.advanceTimersByTime(3000);
    await tick();

    expect(screen.getByText("Uploading")).toBeInTheDocument();
  });

  it("should handle persistent notifications without timeout", async () => {
    const queue = renderQueue();

    queue.add({
      kind: "warning",
      title: "Persistent notification",
      hideCloseButton: true,
    });
    await tick();

    expect(screen.getByText("Persistent notification")).toBeInTheDocument();

    vi.advanceTimersByTime(10000);
    await tick();

    expect(screen.getByText("Persistent notification")).toBeInTheDocument();
  });

  it("should forward toast-only props (pauseOnHover, role, fullWidth, statusIconDescription)", async () => {
    const queue = renderQueue();

    queue.add({
      title: "Saved",
      kind: "success",
      pauseOnHover: true,
      role: "alert",
      fullWidth: true,
      statusIconDescription: "Réussite",
      timeout: 1000,
    });
    await tick();

    const toast = screen.getByRole("alert");
    expect(within(toast).getByRole("img", { name: "Réussite" })).toBeVisible();
    expectInlineStyle(toast, { width: "100%" });

    await fireEvent.mouseEnter(toast);
    vi.advanceTimersByTime(3000);
    await tick();

    expect(screen.getByText("Saved")).toBeInTheDocument();

    await fireEvent.mouseLeave(toast);
    vi.advanceTimersByTime(1000);
    await tick();

    expect(screen.queryByText("Saved")).not.toBeInTheDocument();
  });

  it.each([
    ["top-right", ["Second", "First"]],
    ["bottom-right", ["First", "Second"]],
  ] as const)("should order notifications at %s", async (position, titles) => {
    const queue = renderQueue({ position });

    queue.add({ title: "First" });
    await tick();
    queue.add({ title: "Second" });
    await tick();

    expect(getTitles()).toEqual(titles);
  });

  describe("actions", () => {
    it("renders the action as a tertiary button", async () => {
      const queue = renderQueue();

      queue.add({
        title: "Upload failed",
        action: { label: "Retry" },
      });
      await tick();

      const toast = getToast();
      const retry = within(toast).getByRole("button", { name: "Retry" });
      expect(retry).toHaveClass(
        "bx--toast-notification__action-button",
        "bx--btn--tertiary",
      );
    });

    it("renders an action with href as a link", async () => {
      const queue = renderQueue();

      queue.add({
        title: "Export ready",
        action: { label: "Download", href: "/exports/q3.csv" },
      });
      await tick();

      expect(screen.getByRole("link", { name: "Download" })).toHaveAttribute(
        "href",
        "/exports/q3.csv",
      );
    });

    it("renders no action row without an action", async () => {
      const queue = renderQueue();

      queue.add({ title: "Saved" });
      await tick();

      expect(
        document.querySelector(".bx--toast-notification__actions"),
      ).not.toBeInTheDocument();
    });

    it("calls onClick, removes the toast, and returns focus", async () => {
      const queue = renderQueue();
      const before = focusOutside();
      const onClick = vi.fn();

      queue.add({
        title: "Report deleted",
        action: { label: "Undo", onClick },
      });
      await tick();

      const undo = screen.getByRole("button", { name: "Undo" });
      undo.focus();
      await fireEvent.click(undo);
      await tick();

      expect(onClick).toHaveBeenCalledOnce();
      expect(onClick.mock.calls[0][0]).toBeInstanceOf(MouseEvent);
      expect(screen.queryByText("Report deleted")).not.toBeInTheDocument();
      expect(before).toHaveFocus();
    });

    it("keeps the toast open when onClick calls preventDefault", async () => {
      const queue = renderQueue();

      const id = queue.add({
        title: "Upload failed",
        action: {
          label: "Retry",
          onClick: (event) => {
            event.preventDefault();
            queue.update(id, { title: "Retrying" });
          },
        },
      });
      await tick();

      await fireEvent.click(screen.getByRole("button", { name: "Retry" }));
      await tick();

      expect(screen.getByText("Retrying")).toBeInTheDocument();
    });

    it("keeps focus where it is when a toast with an action opens", async () => {
      const queue = renderQueue();
      const before = focusOutside();

      queue.add({
        title: "Upload failed",
        action: { label: "Retry" },
      });
      await tick();
      await tick();

      expect(getToast()).toBeInTheDocument();
      expect(before).toHaveFocus();
    });

    it.each([
      ["an action", { action: { label: "Undo" } }],
      ["actionable", { actionable: true, focusOnOpen: false }],
    ] as const)("ignores timeout for %s", async (_, props) => {
      const queue = renderQueue();

      const id = queue.add({
        title: "Report deleted",
        timeout: 1000,
        ...props,
      });
      await tick();
      vi.advanceTimersByTime(5000);
      await tick();
      expect(screen.getByText("Report deleted")).toBeInTheDocument();

      queue.update(id, { timeout: 500 });
      await tick();
      vi.advanceTimersByTime(5000);
      await tick();
      expect(screen.getByText("Report deleted")).toBeInTheDocument();
    });

    it.each(["top-right", "bottom-right"] as const)(
      "drops the oldest toast without an action first (%s)",
      async (position) => {
        const queue = renderQueue({ position, maxNotifications: 2 });

        queue.add({ title: "Deleted", action: { label: "Undo" } });
        queue.add({ title: "Saved" });
        queue.add({ title: "Published" });
        await tick();

        expect(screen.getByText("Deleted")).toBeInTheDocument();
        expect(screen.queryByText("Saved")).not.toBeInTheDocument();
        expect(screen.getByText("Published")).toBeInTheDocument();
      },
    );

    it("drops the oldest toast when every older toast has an action", async () => {
      const queue = renderQueue({ maxNotifications: 2 });

      queue.add({ title: "First", action: { label: "Undo" } });
      queue.add({ title: "Second", action: { label: "Undo" } });
      queue.add({ title: "Saved" });
      await tick();

      expect(screen.queryByText("First")).not.toBeInTheDocument();
      expect(screen.getByText("Second")).toBeInTheDocument();
      expect(screen.getByText("Saved")).toBeInTheDocument();
    });
  });

  describe("pause", () => {
    async function advance(ms: number) {
      vi.advanceTimersByTime(ms);
      await tick();
    }

    it("pauses every timer while the pointer is in the queue", async () => {
      const queue = renderQueue();
      queue.add({ title: "Saved", timeout: 1000 });
      queue.add({ title: "Synced", timeout: 2000 });
      await tick();

      await advance(400);
      await fireEvent.pointerEnter(getRegion(), { pointerType: "mouse" });
      await advance(5000);
      expect(screen.getByText("Saved")).toBeInTheDocument();
      expect(screen.getByText("Synced")).toBeInTheDocument();

      // Each toast resumes with the time it had left.
      await fireEvent.pointerLeave(getRegion(), { pointerType: "mouse" });
      await advance(599);
      expect(screen.getByText("Saved")).toBeInTheDocument();
      await advance(1);
      expect(screen.queryByText("Saved")).not.toBeInTheDocument();
      await advance(999);
      expect(screen.getByText("Synced")).toBeInTheDocument();
      await advance(1);
      expect(screen.queryByText("Synced")).not.toBeInTheDocument();
    });

    it("does not pause for touch, which has no hover", async () => {
      const queue = renderQueue();
      queue.add({ title: "Saved", timeout: 1000 });
      await tick();

      await fireEvent.pointerEnter(getRegion(), { pointerType: "touch" });
      await advance(1000);

      expect(screen.queryByText("Saved")).not.toBeInTheDocument();
    });

    it("stays paused while focus moves between toasts", async () => {
      const queue = renderQueue();
      queue.add({ title: "Saved", timeout: 1000 });
      queue.add({ title: "Synced", timeout: 1000 });
      await tick();

      const [first, second] = screen.getAllByRole("button", {
        name: "Close notification",
      });
      first.focus();
      await tick();
      await advance(5000);
      second.focus();
      await tick();
      await advance(5000);
      expect(screen.getByText("Saved")).toBeInTheDocument();
      expect(screen.getByText("Synced")).toBeInTheDocument();

      focusOutside();
      await tick();
      await advance(1000);
      expect(screen.queryByText("Saved")).not.toBeInTheDocument();
      expect(screen.queryByText("Synced")).not.toBeInTheDocument();
    });

    it("resumes when the focused toast is removed", async () => {
      const queue = renderQueue();
      queue.add({ title: "Saved" });
      // No control in "Synced", so focus leaves the queue.
      queue.add({
        title: "Synced",
        timeout: 1000,
        hideCloseButton: true,
      });
      await tick();

      const close = closeButton("Saved");
      close.focus();
      await fireEvent.click(close);
      await tick();
      await advance(1000);

      expect(screen.queryByText("Synced")).not.toBeInTheDocument();
    });

    it("starts a toast added while paused paused", async () => {
      const queue = renderQueue();
      queue.add({ title: "Saved", timeout: 1000 });
      await tick();

      await fireEvent.pointerEnter(getRegion(), { pointerType: "mouse" });
      queue.add({ title: "Synced", timeout: 1000 });
      await tick();
      await advance(5000);
      expect(screen.getByText("Synced")).toBeInTheDocument();

      await fireEvent.pointerLeave(getRegion(), { pointerType: "mouse" });
      await advance(1000);
      expect(screen.queryByText("Synced")).not.toBeInTheDocument();
    });

    it("forgets the pointer when the queue empties", async () => {
      const queue = renderQueue();
      queue.add({ title: "Saved" });
      await tick();

      await fireEvent.pointerEnter(getRegion(), { pointerType: "mouse" });
      queue.clear();
      await tick();
      queue.add({ title: "Synced", timeout: 1000 });
      await tick();
      await advance(1000);

      expect(screen.queryByText("Synced")).not.toBeInTheDocument();
    });
  });

  describe("layout hold", () => {
    it("keeps a closed toast's space until the pointer leaves", async () => {
      const queue = renderQueue();
      queue.add({ title: "Saved" });
      queue.add({ title: "Synced" });
      await tick();

      await fireEvent.pointerEnter(getRegion(), { pointerType: "mouse" });
      // The newest toast, at the top. "Saved" would slide into its place.
      await fireEvent.click(
        screen.getAllByRole("button", { name: "Close notification" })[0],
      );
      const placeholder = getRegion().querySelector(
        ".bx--notification-queue__placeholder",
      );
      expect(placeholder).toHaveAttribute("aria-hidden", "true");
      expect(getTitles()).toEqual(["Saved"]);

      await fireEvent.pointerLeave(getRegion(), { pointerType: "mouse" });
      expect(placeholder).toBeInTheDocument();
      vi.advanceTimersByTime(NOTIFICATION_QUEUE_COLLAPSE_MS);
      await tick();
      expect(placeholder).not.toBeInTheDocument();
    });

    it("holds drops while focus is in the queue", async () => {
      const queue = renderQueue({ maxNotifications: 2 });
      queue.add({ title: "First" });
      queue.add({ title: "Second" });
      await tick();

      screen.getAllByRole("button", { name: "Close notification" })[0].focus();
      queue.add({ title: "Third" });
      await tick();
      expect(getTitles()).toEqual(["Second", "First", "Third"]);

      focusOutside();
      await tick();
      expect(getTitles()).toEqual(["Third", "Second"]);
    });

    it("moves focus to the newest toast on F6 during a hold", async () => {
      const queue = renderQueue();
      const before = focusOutside();
      queue.add({
        title: "First",
        action: { label: "Undo first" },
      });
      await tick();

      await fireEvent.pointerEnter(getRegion(), { pointerType: "mouse" });
      queue.add({
        title: "Second",
        action: { label: "Undo second" },
      });
      await tick();
      expect(getTitles()).toEqual(["First", "Second"]);

      await fireEvent.keyDown(before, { key: "F6" });
      expect(screen.getByRole("button", { name: "Undo second" })).toHaveFocus();
    });
  });

  describe("landmark", () => {
    it("names the region with labelText", async () => {
      const queue = renderQueue({ labelText: "Alerts" });

      queue.add({ title: "Saved" });
      await tick();

      expect(
        screen.getByRole("region", { name: "Alerts" }),
      ).toBeInTheDocument();
    });

    it.each(["top-right", "bottom-right"] as const)(
      "moves focus to the newest toast on F6 and back on Shift+F6 (%s)",
      async (position) => {
        const queue = renderQueue({ position });
        const before = focusOutside();

        queue.add({
          title: "First",
          action: { label: "Undo first" },
        });
        queue.add({
          title: "Second",
          action: { label: "Undo second" },
        });
        await tick();

        await fireEvent.keyDown(before, { key: "F6" });
        const undo = screen.getByRole("button", { name: "Undo second" });
        expect(undo).toHaveFocus();

        await fireEvent.keyDown(undo, { key: "F6", shiftKey: true });
        expect(before).toHaveFocus();
      },
    );

    it("focuses the close button of a toast without an action", async () => {
      const queue = renderQueue();
      document.body.focus();

      queue.add({ title: "Saved" });
      await tick();

      await fireEvent.keyDown(document.body, { key: "F6" });
      expect(
        screen.getByRole("button", { name: "Close notification" }),
      ).toHaveFocus();
    });

    it("leaves F6 to the browser when no toast has a control", async () => {
      const queue = renderQueue();

      queue.add({ title: "Saving", hideCloseButton: true });
      await tick();

      const event = new KeyboardEvent("keydown", {
        key: "F6",
        bubbles: true,
        cancelable: true,
      });
      window.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
    });
  });

  describe("focus after close", () => {
    async function setup(
      position: "top-right" | "bottom-right",
      notifications: Parameters<NotificationQueueComponent["add"]>[0][],
    ) {
      const queue = renderQueue({ position });
      const before = focusOutside();

      for (const notification of notifications) queue.add(notification);
      await tick();
      await tick();
      return { queue, before };
    }

    // Top positions show the newest toast first: C, B, A.
    it.each([
      { position: "top-right", close: "B", next: "A" },
      { position: "top-right", close: "A", next: "B" },
      { position: "bottom-right", close: "B", next: "C" },
      { position: "bottom-right", close: "C", next: "B" },
    ] as const)(
      "moves focus from $close to $next ($position)",
      async ({ position, close, next }) => {
        await setup(position, [{ title: "A" }, { title: "B" }, { title: "C" }]);
        closeButton(close).focus();

        await fireEvent.click(closeButton(close));
        await tick();

        expect(screen.queryByText(close)).not.toBeInTheDocument();
        expect(closeButton(next)).toHaveFocus();
      },
    );

    it("moves focus to the next toast when Escape closes an actionable one", async () => {
      const { queue, before } = await setup("top-right", [
        { title: "A", actionable: true },
      ]);
      before.focus();
      queue.add({ title: "B", actionable: true });
      await tick();
      await tick();
      expect(closeButton("B")).toHaveFocus();

      await fireEvent.keyDown(closeButton("B"), { key: "Escape" });
      await tick();

      expect(closeButton("A")).toHaveFocus();
    });

    it("moves focus to the next toast when an action closes its toast", async () => {
      const { before } = await setup("top-right", [
        { title: "A", action: { label: "Undo A" } },
        { title: "B", action: { label: "Undo B" } },
      ]);
      await fireEvent.keyDown(before, { key: "F6" });

      await fireEvent.click(screen.getByRole("button", { name: "Undo B" }));
      await tick();

      expect(screen.getByRole("button", { name: "Undo A" })).toHaveFocus();
    });

    it("returns focus to where F6 took it from once the queue empties", async () => {
      const { before } = await setup("top-right", [
        { title: "A" },
        { title: "B" },
      ]);
      await fireEvent.keyDown(before, { key: "F6" });

      await fireEvent.click(closeButton("B"));
      await tick();
      expect(closeButton("A")).toHaveFocus();

      await fireEvent.click(closeButton("A"));
      await tick();
      expect(screen.queryByRole("region")).not.toBeInTheDocument();
      expect(before).toHaveFocus();
    });

    it("keeps focus in place when a timeout closes a toast", async () => {
      const { before } = await setup("top-right", [
        { title: "A", timeout: 1000 },
        { title: "B" },
      ]);

      vi.advanceTimersByTime(1000);
      await tick();

      expect(screen.queryByText("A")).not.toBeInTheDocument();
      expect(before).toHaveFocus();
    });

    it("keeps focus in place when a toast closes without focus", async () => {
      const { queue, before } = await setup("top-right", [
        { id: "a", title: "A" },
        { id: "b", title: "B" },
        { id: "c", title: "C" },
      ]);
      await fireEvent.keyDown(before, { key: "F6" });
      closeButton("A").focus();

      queue.remove("b");
      await tick();

      expect(closeButton("A")).toHaveFocus();
    });
  });
});
