import { createMessages } from "carbon-components-svelte/Notification/messages.js";
import { get } from "svelte/store";

const START = new Date("2026-12-21T09:14:00Z");

describe("createMessages", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(START);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const later = (minutes: number) =>
    vi.setSystemTime(START.getTime() + minutes * 60_000);

  it("adds messages with a toast, the newest first", () => {
    const messages = createMessages([
      { id: "old", title: "Old", timestamp: "2026-12-20T09:00:00Z" },
    ]);
    const first = messages.add({ title: "First" });
    const second = messages.add({ title: "Second" });

    expect(get(messages)).toMatchObject([
      { id: second, title: "Second", toast: true, timestamp: START.getTime() },
      { id: first, title: "First", toast: true },
      { id: "old", title: "Old", toast: false },
    ]);
  });

  it("counts what needs somebody until it is solved, not until it is read", () => {
    const messages = createMessages();
    const { attention, unread } = messages;
    const id = messages.add({
      kind: "error",
      title: "Backup of accounts-db failed",
      needsAction: true,
      action: { label: "Make room" },
    });
    messages.markAllRead();
    expect(get(attention)).toBe(1);
    expect(get(unread)).toBe(0);

    messages.closeToast(id);
    later(5);
    expect(messages.resolve(id, { by: "Priya Raman" })).toBe(true);
    expect(get(attention)).toBe(0);
    expect(get(unread)).toBe(1);
    expect(get(messages)).toMatchObject([
      {
        id,
        kind: "success",
        needsAction: false,
        action: undefined,
        toast: true,
        timestamp: START.getTime() + 300_000,
        resolved: {
          by: "Priya Raman",
          timestamp: START.getTime() + 300_000,
        },
      },
    ]);
  });

  it("shows the toast of a job when it starts and when it ends, not for its progress", () => {
    const messages = createMessages();
    const id = messages.add({
      title: "Importing customers.csv",
      progress: { value: 0 },
    });
    const toast = () => get(messages)[0].toast;
    expect(toast()).toBe(true);
    expect(get(messages.unread)).toBe(0);

    messages.closeToast(id);
    later(1);
    messages.update(id, { progress: { value: 40 } });
    expect(toast()).toBe(false);
    expect(get(messages)[0].timestamp).toBe(START.getTime());

    messages.update(id, {
      kind: "success",
      title: "Imported customers.csv",
      progress: undefined,
    });
    expect(toast()).toBe(true);
    expect(get(messages)[0].timestamp).toBe(START.getTime() + 60_000);
    expect(get(messages.unread)).toBe(1);
  });

  it("is the same message when a solved job fails again", () => {
    const messages = createMessages();
    const id = messages.add({ title: "Backup failed", needsAction: true });
    messages.resolve(id, { by: "Priya Raman" });
    messages.closeToast(id);
    messages.update(id, { kind: "error", needsAction: true });
    messages.update(id, { statusIconDescription: "Fehler" });

    expect(get(messages)).toMatchObject([
      { id, kind: "error", toast: true, resolved: undefined },
    ]);
    expect(get(messages.attention)).toBe(1);

    messages.resolve(id);
    expect(get(messages)[0].statusIconDescription).toBeUndefined();
  });

  it("shows no toast for silent messages", () => {
    const messages = createMessages();
    const id = messages.add({
      title: "Lena Vogt gave you access",
      silent: true,
    });
    expect(get(messages)[0].toast).toBe(false);
    expect(get(messages.unread)).toBe(1);

    messages.update(id, { needsAction: true });
    expect(get(messages)[0].toast).toBe(false);
  });

  it("makes messages with one key one message, until it is read", () => {
    const messages = createMessages();
    const restart = (item: string) =>
      messages.add({
        key: "restart",
        item,
        title: (items) =>
          items.length === 1
            ? `${items[0]} restarted`
            : `${items.length} instances restarted`,
      });
    const id = restart("web-01");
    messages.closeToast(id);
    later(1);
    expect(restart("web-02")).toBe(id);
    expect(restart("web-02")).toBe(id);
    expect(get(messages)).toMatchObject([
      {
        id,
        title: "2 instances restarted",
        items: ["web-01", "web-02"],
        toast: true,
        timestamp: START.getTime() + 60_000,
      },
    ]);

    messages.markRead(id);
    expect(restart("web-03")).not.toBe(id);
    expect(get(messages).map(({ title }) => title)).toEqual([
      "web-03 restarted",
      "2 instances restarted",
    ]);
  });

  it("keeps one message for a key that still needs action, also when read", () => {
    const messages = createMessages();
    const fail = () =>
      messages.add({ key: "backup", title: "Failed", needsAction: true });
    const id = fail();
    messages.markRead(id);
    expect(fail()).toBe(id);

    messages.resolve(id);
    expect(fail()).not.toBe(id);
  });

  it("ignores a second message with the same id", () => {
    const messages = createMessages([{ id: "a", title: "A" }]);
    expect(messages.add({ id: "a", title: "Again" })).toBe("a");
    expect(get(messages)).toMatchObject([{ title: "A" }]);
  });

  it("puts a removed message back in its place, without a toast", () => {
    const messages = createMessages();
    const ids = ["A", "B", "C"].map((title, index) => {
      later(index);
      return messages.add({ title });
    });
    const undo = messages.remove(ids[1]);
    expect(get(messages).map(({ title }) => title)).toEqual(["C", "A"]);

    undo();
    undo();
    expect(get(messages).map(({ title }) => title)).toEqual(["C", "B", "A"]);
    expect(get(messages)[1].toast).toBe(false);
  });

  it("replaces the list without new toasts, and keeps the open ones", () => {
    const messages = createMessages();
    messages.add({ id: "a", title: "A" });
    messages.set([
      { id: "b", title: "B" },
      { id: "a", title: "A2" },
    ]);

    expect(get(messages)).toMatchObject([
      { id: "b", toast: false },
      { id: "a", title: "A2", toast: true },
    ]);
  });

  it("takes a timestamp that can't be read as now", () => {
    const messages = createMessages([{ title: "A", timestamp: "soon" }]);
    expect(get(messages)[0].timestamp).toBe(START.getTime());
  });

  it("says when there is no message to change", () => {
    const messages = createMessages();
    expect(messages.update("none", { title: "A" })).toBe(false);
    expect(messages.resolve("none")).toBe(false);
  });
});
