import { render, screen } from "@testing-library/svelte";
import NotificationQueue from "carbon-components-svelte/Notification/NotificationQueue.svelte";
import { createMessages } from "carbon-components-svelte/Notification/messages.js";
import { tick } from "svelte";
import { get } from "svelte/store";
import { user } from "../utils/user";

const titles = () =>
  Array.from(
    document.querySelectorAll(".bx--toast-notification__title"),
    (title) => title.textContent,
  );

const setup = (props: Record<string, unknown> = {}) => {
  const messages = createMessages();
  render(NotificationQueue, { messages, position: "bottom-end", ...props });
  return messages;
};

describe("NotificationQueue with messages", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const pass = async (ms: number) => {
    vi.advanceTimersByTime(ms);
    await tick();
  };

  it("keeps the message in the list when its toast times out", async () => {
    const messages = setup();
    messages.add({ title: "Snapshot created" });
    await tick();
    expect(titles()).toEqual(["Snapshot created"]);

    await pass(4999);
    expect(titles()).toEqual(["Snapshot created"]);
    await pass(1);
    expect(titles()).toEqual([]);
    expect(get(messages)).toMatchObject([
      { title: "Snapshot created", toast: false, read: false },
    ]);
  });

  it("shows what needs action until it is closed, and other actions for 10 seconds", async () => {
    const messages = setup();
    messages.add({
      title: "Backup failed",
      needsAction: true,
      action: { label: "Make room" },
    });
    messages.add({ title: "Report is ready", action: { label: "Open" } });
    await tick();
    await pass(9999);
    expect(titles()).toEqual(["Backup failed", "Report is ready"]);
    await pass(60_000);
    expect(titles()).toEqual(["Backup failed"]);
  });

  it("gives a long text more time", async () => {
    const messages = setup();
    messages.add({ title: "A".repeat(80), subtitle: "B".repeat(21) });
    await tick();
    await pass(6999);
    expect(titles()).toHaveLength(1);
    await pass(1);
    expect(titles()).toHaveLength(0);
  });

  it("says who solved it, in the toast that is open", async () => {
    const messages = setup();
    const id = messages.add({ title: "Backup failed", needsAction: true });
    await tick();
    const toast = document.querySelector(".bx--toast-notification");
    await pass(1000);
    messages.resolve(id, { by: "Priya Raman", title: "Backup is done" });
    await tick();

    expect(document.querySelector(".bx--toast-notification")).toBe(toast);
    expect(toast).toHaveClass("bx--toast-notification--success");
    expect(toast).toHaveTextContent("Backup is done Solved by Priya Raman");
    await pass(6000);
    expect(titles()).toEqual([]);
  });

  it("starts the time again for news in an open toast", async () => {
    const messages = setup();
    const add = (item: string) =>
      messages.add({ key: "restart", item, title: (all) => all.join(", ") });
    add("web-01");
    await tick();
    await pass(4000);
    add("web-02");
    await tick();
    await pass(4000);
    add("web-03");
    await tick();
    await pass(4000);
    expect(titles()).toEqual(["web-01, web-02, web-03"]);
    await pass(1001);
    expect(titles()).toEqual([]);
  });

  it("shows a job for 5 seconds with its progress, and again when it ends", async () => {
    const messages = setup();
    const id = messages.add({
      title: "Importing",
      progress: { value: 10, text: "2,000 of 20,000 rows" },
    });
    await tick();
    expect(screen.getByRole("progressbar")).toHaveAttribute(
      "aria-valuenow",
      "10",
    );
    messages.update(id, { progress: { value: 20, text: "4,000 rows" } });
    await pass(5000);
    expect(titles()).toEqual([]);

    messages.update(id, { title: "Imported", progress: undefined });
    await tick();
    expect(titles()).toEqual(["Imported"]);
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
  });

  it("does not announce the progress of a job", async () => {
    const messages = setup();
    const id = messages.add({
      title: "Importing",
      progress: { value: 10, text: "2,000 rows" },
    });
    await tick();
    await pass(500);
    const said = () =>
      Array.from(
        document.querySelectorAll('[role="status"], [aria-live="polite"]'),
        (region) => region.textContent?.trim(),
      ).filter(Boolean);
    expect(said()).toEqual(["Information Importing"]);

    messages.update(id, { progress: { value: 20, text: "4,000 rows" } });
    await tick();
    await pass(500);
    expect(said()).toEqual(["Information Importing"]);
  });

  it("closes the toast for the message in every way that it goes", async () => {
    const messages = createMessages();
    const { component } = render(NotificationQueue, {
      messages,
      maxNotifications: 2,
    });
    const open = () =>
      get(messages)
        .filter(({ toast }) => toast)
        .map(({ title }) => title);
    for (const title of ["A", "B", "C"]) messages.add({ id: title, title });
    await tick();
    await tick();
    expect(titles()).toEqual(["C", "B"]);
    expect(open()).toEqual(["C", "B"]);

    component.remove("B");
    await tick();
    expect(open()).toEqual(["C"]);

    component.clear();
    await tick();
    expect(open()).toEqual([]);
    expect(get(messages)).toHaveLength(3);
  });

  it("takes the toast of a removed message away", async () => {
    const messages = setup();
    const id = messages.add({ title: "A" });
    await tick();
    messages.remove(id);
    await tick();
    expect(titles()).toEqual([]);
  });

  it("marks a message as read when its action is used", async () => {
    vi.useRealTimers();
    const onClick = vi.fn();
    const messages = setup();
    messages.add({
      title: "Report is ready",
      action: { label: "Open", onClick },
    });
    await user.click(await screen.findByRole("button", { name: "Open" }));

    expect(onClick).toHaveBeenCalledTimes(1);
    expect(get(messages)).toMatchObject([{ read: true, toast: false }]);
  });

  it("sets toastProps on all toasts, under those of a notification", async () => {
    const messages = createMessages();
    const { component } = render(NotificationQueue, {
      messages,
      toastProps: { lowContrast: true, closeButtonDescription: "Schließen" },
    });
    messages.add({ title: "A" });
    component.add({ title: "B", lowContrast: false });
    await tick();

    expect(screen.getAllByRole("button", { name: "Schließen" })).toHaveLength(
      2,
    );
    expect(
      screen.getByText("A").closest(".bx--toast-notification"),
    ).toHaveClass("bx--toast-notification--low-contrast");
    expect(
      screen.getByText("B").closest(".bx--toast-notification"),
    ).toHaveClass("bx--toast-notification--high-contrast");
  });

  it("has a spinner for a job without a known end", async () => {
    const messages = setup();
    const id = messages.add({
      title: "Importing",
      progress: { text: "Reading the file" },
    });
    await tick();
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
    expect(document.querySelector(".bx--loading")).toBeInTheDocument();
    expect(screen.getByText("Reading the file")).toBeInTheDocument();

    messages.update(id, { progress: { value: 40 } });
    await tick();
    expect(screen.getByRole("progressbar")).toBeInTheDocument();
    expect(document.querySelector(".bx--loading")).not.toBeInTheDocument();
  });
});
