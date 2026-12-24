import { createMessages } from "carbon-components-svelte/Notification/messages.js";
import { get } from "svelte/store";

const settle = () => new Promise((resolve) => setTimeout(resolve));

const deferred = <T = void>() => {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
};

describe("messages.promise", () => {
  it("is one message from start to end, with a toast at both", async () => {
    const messages = createMessages();
    const job = deferred<number>();
    const task = messages.promise(job.promise, {
      loading: { title: "Importing", source: "Storage" },
      success: (rows) => `Imported ${rows} rows`,
    });
    expect(task).toBe(job.promise);
    const [{ id }] = get(messages);
    expect(get(messages)).toMatchObject([
      { title: "Importing", kind: "info", progress: {}, toast: true },
    ]);

    messages.closeToast(id);
    job.resolve(20);
    await settle();
    expect(get(messages)).toMatchObject([
      {
        id,
        title: "Imported 20 rows",
        source: "Storage",
        kind: "success",
        progress: undefined,
        toast: true,
      },
    ]);
  });

  it("takes over the message of the last time, without its error", async () => {
    const messages = createMessages();
    const run = (task: Promise<void>) => {
      messages
        .promise(task, {
          loading: { id: "import", title: "Importing" },
          success: "Imported",
          error: (reason) => ({
            title: "Failed",
            subtitle: String(reason),
            needsAction: true,
            action: { label: "Try again" },
          }),
        })
        .catch(() => {});
    };
    run(Promise.reject("no file"));
    await settle();
    expect(get(messages)).toMatchObject([
      { title: "Failed", subtitle: "no file", kind: "error" },
    ]);
    expect(get(messages.attention)).toBe(1);

    const again = deferred();
    run(again.promise);
    expect(get(messages)).toMatchObject([
      {
        title: "Importing",
        subtitle: undefined,
        action: undefined,
        needsAction: false,
        kind: "info",
        toast: true,
      },
    ]);
    again.resolve();
    await settle();
    expect(get(messages)).toMatchObject([{ title: "Imported" }]);
  });

  it("leaves the message to the job that started last", async () => {
    const messages = createMessages();
    const first = deferred();
    const second = deferred();
    for (const { promise } of [first, second]) {
      messages.promise(promise, {
        loading: { id: "import", title: "Importing" },
        success: "Imported",
      });
    }
    first.resolve();
    await settle();
    expect(get(messages)[0].title).toBe("Importing");
    second.resolve();
    await settle();
    expect(get(messages)[0].title).toBe("Imported");
  });

  it("brings a removed message back only when the job fails", async () => {
    const messages = createMessages();
    const good = deferred();
    const bad = deferred();
    messages.promise(good.promise, { loading: "Good", success: "Done" });
    messages
      .promise(bad.promise, { loading: "Bad", error: "Not done" })
      .catch(() => {});
    for (const { id } of get(messages)) messages.remove(id);

    good.resolve();
    bad.reject(new Error("no"));
    await settle();
    expect(get(messages)).toMatchObject([
      { title: "Not done", kind: "error", progress: undefined, toast: true },
    ]);
  });
});

describe("messages.undoable", () => {
  const undoFrom = (messages: ReturnType<typeof createMessages>) =>
    get(messages)[0].action?.onClick?.(new MouseEvent("click"));

  it("commits at once, and takes the message away after Undo", async () => {
    const messages = createMessages();
    const calls: string[] = [];
    const commit = deferred();
    messages.undoable({
      title: "Deleted: Sales",
      commit: () => {
        calls.push("commit");
        return commit.promise;
      },
      undo: () => calls.push("undo"),
    });
    expect(calls).toEqual(["commit"]);
    expect(get(messages)).toMatchObject([
      { title: "Deleted: Sales", action: { label: "Undo" }, toast: true },
    ]);

    undoFrom(messages);
    expect(get(messages)).toEqual([]);
    await settle();
    // The server has to hear of the deletion before it can take it back.
    expect(calls).toEqual(["commit"]);
    commit.resolve();
    await settle();
    expect(calls).toEqual(["commit", "undo"]);
  });

  it("says that the commit failed, without Undo", async () => {
    const messages = createMessages();
    const undo = vi.fn();
    const failure = new Error("offline");
    const task = messages.undoable({
      title: "Deleted: Sales",
      commit: () => {
        throw failure;
      },
      undo,
      error: (reason) => ({
        title: "Sales is not deleted",
        subtitle: (reason as Error).message,
      }),
    });
    await expect(task).rejects.toBe(failure);
    await settle();
    expect(get(messages)).toMatchObject([
      {
        title: "Sales is not deleted",
        subtitle: "offline",
        kind: "error",
        action: undefined,
        toast: true,
      },
    ]);
  });

  it("removes the message of a failed commit without a text for it", async () => {
    const messages = createMessages();
    messages
      .undoable({
        title: "Deleted: Sales",
        commit: () => Promise.reject(new Error("offline")),
        undo: vi.fn(),
      })
      .catch(() => {});
    await settle();
    expect(get(messages)).toEqual([]);
  });

  it("doesn't undo a commit that failed", async () => {
    const messages = createMessages();
    const commit = deferred();
    const undo = vi.fn();
    messages
      .undoable({
        title: "Deleted: Sales",
        commit: () => commit.promise,
        undo,
        error: "Sales is not deleted",
      })
      .catch(() => {});
    undoFrom(messages);
    commit.reject(new Error("offline"));
    await settle();
    expect(undo).not.toHaveBeenCalled();
    expect(get(messages)).toEqual([]);
  });

  it("offers Undo again when it failed", async () => {
    const messages = createMessages();
    const undo = vi
      .fn<() => Promise<void>>()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValue();
    messages.undoable({
      title: "Deleted: Sales",
      commit: () => {},
      undo,
      undoError: "Sales is still deleted",
    });
    undoFrom(messages);
    await settle();
    expect(get(messages)).toMatchObject([
      {
        title: "Sales is still deleted",
        kind: "error",
        action: { label: "Undo" },
        toast: true,
      },
    ]);
    undoFrom(messages);
    await settle();
    expect(undo).toHaveBeenCalledTimes(2);
    expect(get(messages)).toEqual([]);
  });
});
