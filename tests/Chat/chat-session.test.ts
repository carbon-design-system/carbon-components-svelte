// @vitest-environment node
import type { ChatChunk } from "carbon-components-svelte/Chat/chat-adapters.js";
import {
  type ChatRequest,
  createChatSession,
} from "carbon-components-svelte/Chat/chat-session.js";
import { get } from "svelte/store";

/** A reply that yields only what the test pushes, when it pushes it. */
function controlled() {
  const queue: Array<ChatChunk | Error | null> = [];
  let wake: (() => void) | undefined;
  const push = (chunk: ChatChunk | Error | null) => {
    queue.push(chunk);
    wake?.();
  };
  async function* iterate() {
    for (;;) {
      while (queue.length === 0) {
        // eslint-disable-next-line no-await-in-loop -- waits for the next push
        await new Promise<void>((resolve) => {
          wake = resolve;
        });
      }
      const next = queue.shift();
      if (next === null) return;
      if (next instanceof Error) throw next;
      yield next as ChatChunk;
    }
  }
  return { iterate: iterate(), push };
}

/** A reply of fixed chunks. */
const replyOf = (...chunks: ChatChunk[]): AsyncIterable<ChatChunk> => ({
  [Symbol.asyncIterator]: () => {
    let index = 0;
    return {
      next: () =>
        Promise.resolve(
          index < chunks.length
            ? { done: false as const, value: chunks[index++] }
            : { done: true as const, value: undefined },
        ),
    };
  },
});

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
const last = (session: ReturnType<typeof createChatSession>) => {
  const { messages } = get(session);
  return messages[messages.length - 1];
};

describe("createChatSession", () => {
  it("adds the prompt, waits, streams the reply and ends done", async () => {
    const reply = controlled();
    const session = createChatSession({
      onSend: () => reply.iterate,
      update: "sync",
    });

    session.send({ text: "Why is billing slow?" });
    expect(get(session).status).toBe("submitted");
    expect(get(session).messages.map((m) => [m.role, m.content])).toEqual([
      ["user", "Why is billing slow?"],
      ["assistant", ""],
    ]);

    reply.push("It reads ");
    await settle();
    expect(get(session).status).toBe("streaming");
    reply.push("one row at a time.");
    reply.push(null);
    await settle();

    expect(last(session)).toMatchObject({
      role: "assistant",
      content: "It reads one row at a time.",
      state: "done",
    });
    expect(get(session).status).toBe("ready");
  });

  it("gives onSend the prompt, its attachments, a signal and the conversation", async () => {
    const onSend = vi.fn((_request: ChatRequest) => replyOf("ok"));
    const session = createChatSession({
      onSend,
      update: "sync",
      messages: [
        { role: "user", content: "hi" },
        { role: "assistant", content: "hello" },
      ],
    });
    const file = { name: "a.png" };

    session.send({ text: "look", attachments: [file] });
    await settle();

    const request = onSend.mock.calls[0][0];
    expect(request.text).toBe("look");
    expect(request.attachments).toEqual([file]);
    expect(request.signal).toBeInstanceOf(AbortSignal);
    expect(request.messages.map((m) => m.content)).toEqual([
      "hi",
      "hello",
      "look",
    ]);
  });

  it("refuses a message while a reply is arriving", () => {
    const reply = controlled();
    const session = createChatSession({ onSend: () => reply.iterate });

    expect(session.send({ text: "one" })).toBe(true);
    expect(session.send({ text: "two" })).toBe(false);
    expect(get(session).messages).toHaveLength(2);
  });

  it("joins the chunks of a frame into one update", async () => {
    const frames: Array<() => void> = [];
    vi.stubGlobal("requestAnimationFrame", (callback: () => void) =>
      frames.push(callback),
    );
    const reply = controlled();
    const session = createChatSession({ onSend: () => reply.iterate });
    let updates = 0;
    session.subscribe(() => updates++);
    session.send({ text: "go" });
    updates = 0;

    for (const word of ["a ", "b ", "c ", "d "]) reply.push(word);
    await settle();
    expect(last(session).content).toBe("");
    expect(frames).toHaveLength(1);

    frames[0]();
    expect(last(session).content).toBe("a b c d ");
    expect(updates).toBeLessThanOrEqual(3);
    reply.push(null);
    vi.unstubAllGlobals();
  });

  it("stops: keeps what arrived, aborts the signal and ignores the rest", async () => {
    const reply = controlled();
    let signal: AbortSignal | undefined;
    const session = createChatSession({
      onSend: (request) => {
        signal = request.signal;
        return reply.iterate;
      },
      update: "sync",
    });
    session.send({ text: "go" });
    reply.push("Two ser");
    await settle();

    session.stop();
    reply.push("vices failed.");
    await settle();

    expect(signal?.aborted).toBe(true);
    expect(last(session)).toMatchObject({
      content: "Two ",
      state: "stopped",
    });
    expect(get(session).status).toBe("ready");
  });

  it.each([
    ["Two ser", "Two "],
    ["Ser", "Ser"],
    ["It failed.", "It failed."],
    ["請求匯出很", "請求匯出很"],
    ["See 請求匯", "See 請求匯"],
  ])("a reply cut at %j keeps %j", async (cut, kept) => {
    const reply = controlled();
    const session = createChatSession({ onSend: () => reply.iterate });
    session.send({ text: "go" });
    reply.push(cut);
    await settle();

    session.stop();

    expect(last(session).content).toBe(kept);
  });

  it("marks a reply that throws as failed, with what it said so far", async () => {
    const reply = controlled();
    const session = createChatSession({
      onSend: () => reply.iterate,
      update: "sync",
    });
    session.send({ text: "go" });
    reply.push("Half a ");
    reply.push(new Error("The connection was lost"));
    await settle();

    expect(get(session).status).toBe("ready");
    expect(last(session)).toMatchObject({
      content: "Half a ",
      state: "failed",
      error: { message: "The connection was lost" },
    });
  });

  it("goes on with a stopped reply where it was cut", async () => {
    const replies = ["first", "second"].map(() => controlled());
    const onSend = vi.fn(
      (_request: ChatRequest) => replies[onSend.mock.calls.length - 1].iterate,
    );
    const session = createChatSession({ onSend, update: "sync" });
    session.send({ text: "go" });
    expect(session.resume()).toBe(false);
    replies[0].push("Two ser");
    await settle();
    session.stop();
    const { id } = last(session);

    expect(session.resume()).toBe(true);
    expect(onSend.mock.calls[1][0]).toMatchObject({
      text: "go",
      partial: "Two",
      messages: [{ content: "go" }],
    });
    expect(last(session)).toMatchObject({ id, state: "streaming" });
    replies[1].push(" services failed.");
    replies[1].push(null);
    await settle();

    expect(last(session)).toMatchObject({
      id,
      content: "Two services failed.",
      state: "done",
      versions: 1,
    });
    expect(session.resume()).toBe(false);
  });

  it("leaves an empty reply out of what the next request gets", async () => {
    const onSend = vi
      .fn((_request: ChatRequest) => replyOf("ok"))
      .mockImplementationOnce(() => {
        throw new Error("offline");
      });
    const session = createChatSession({ onSend, update: "sync" });
    session.send({ text: "one" });
    await settle();
    session.send({ text: "two" });

    expect(onSend.mock.calls[1][0].messages.map((m) => m.content)).toEqual([
      "one",
      "two",
    ]);
  });

  describe("versions", () => {
    /** Answers "re: <text> <n>", with n counting the requests. */
    function counted(options = {}) {
      const onSend = vi.fn(({ text }: ChatRequest) =>
        replyOf(`re: ${text} ${onSend.mock.calls.length}`),
      );
      return createChatSession({ onSend, update: "sync", ...options });
    }

    const shown = (session: ReturnType<typeof createChatSession>) =>
      get(session).messages.map((m) => [m.content, m.version, m.versions]);

    async function twoTurns() {
      const session = counted();
      session.send({ text: "a" });
      await settle();
      session.send({ text: "b" });
      await settle();
      return session;
    }

    it("regenerate adds a version of the last reply", async () => {
      const session = await twoTurns();

      expect(session.regenerate()).toBe(true);
      await settle();

      expect(shown(session)).toEqual([
        ["a", 1, 1],
        ["re: a 1", 1, 1],
        ["b", 1, 1],
        ["re: b 3", 2, 2],
      ]);
    });

    it("turning back to a version brings back what followed it", async () => {
      const session = await twoTurns();
      const before = shown(session);
      const reply = get(session).messages[1].id;

      session.regenerate(reply);
      await settle();
      expect(shown(session)).toEqual([
        ["a", 1, 1],
        ["re: a 3", 2, 2],
      ]);

      expect(session.showVersion(reply, 1)).toBe(true);
      expect(shown(session).map(([content]) => content)).toEqual(
        before.map(([content]) => content),
      );
      expect(session.showVersion(reply, 3)).toBe(false);
      expect(session.showVersion("nope", 1)).toBe(false);
    });

    it("edit adds a version of the message and keeps its attachments", async () => {
      const file = { name: "a.png" };
      const session = counted();
      session.send({ text: "a", attachments: [file] });
      await settle();
      const [first, reply] = get(session).messages;

      expect(session.edit(first.id, { text: "a2" })).toBe(true);
      await settle();

      expect(shown(session)).toEqual([
        ["a2", 2, 2],
        ["re: a2 2", 1, 1],
      ]);
      expect(get(session).messages[0].attachments).toEqual([file]);
      expect(session.edit(reply.id, { text: "x" })).toBe(false);
    });

    it("replaces a reply that failed before it said anything", async () => {
      const onSend = vi
        .fn((_request: ChatRequest) => replyOf("ok"))
        .mockImplementationOnce(() => {
          throw new Error("offline");
        });
      const session = createChatSession({ onSend, update: "sync" });
      session.send({ text: "a" });
      await settle();

      session.regenerate();
      await settle();

      expect(shown(session)).toEqual([
        ["a", 1, 1],
        ["ok", 1, 1],
      ]);
      expect(get(session).all).toHaveLength(2);
    });

    it("keeps a reply arriving while another version is shown", async () => {
      const reply = controlled();
      const session = createChatSession({
        onSend: () => reply.iterate,
        update: "sync",
        messages: [
          { role: "user", content: "a" },
          { role: "assistant", content: "re: a" },
        ],
      });
      const { id } = last(session);
      session.regenerate();
      reply.push("again");
      await settle();

      session.showVersion(id, 1);
      expect(last(session).content).toBe("re: a");
      expect(get(session).status).toBe("streaming");
      reply.push(" and again");
      reply.push(null);
      await settle();
      session.showVersion(id, 2);

      expect(last(session)).toMatchObject({
        content: "again and again",
        state: "done",
      });
    });

    it("restores a saved conversation and the version that was shown", async () => {
      const session = await twoTurns();
      const reply = get(session).messages[1].id;
      session.regenerate(reply);
      await settle();
      session.showVersion(reply, 1);
      const { all, messages } = get(session);

      const restored = counted({
        messages: JSON.parse(JSON.stringify(all)),
        current: messages[messages.length - 1].id,
      });

      expect(shown(restored)).toEqual(shown(session));
      expect(get(restored).all).toEqual(all);
    });
  });

  it("restores a reply that was saved while it arrived as stopped", () => {
    const session = createChatSession({
      onSend: () => replyOf("rest"),
      messages: [
        { role: "user", content: "a" },
        { role: "assistant", content: "Half", state: "streaming" },
      ],
    });

    expect(last(session).state).toBe("stopped");
    expect(session.resume()).toBe(true);
  });

  it("keeps sources and the status line, and leaves out a type it doesn't know", async () => {
    const reply = controlled();
    const session = createChatSession({
      onSend: () => reply.iterate,
      update: "sync",
    });
    session.send({ text: "go" });

    reply.push({ type: "status", text: "Searching the docs" });
    await settle();
    expect(last(session).statusText).toBe("Searching the docs");

    reply.push({ type: "text", text: "Answer." });
    reply.push({
      type: "source",
      title: "Runbook",
      url: "https://example.com/r",
    });
    reply.push({ type: "tool-call", name: "x" } as unknown as ChatChunk);
    reply.push(null);
    await settle();

    expect(last(session)).toMatchObject({
      content: "Answer.",
      sources: [{ title: "Runbook", url: "https://example.com/r" }],
      statusText: "",
    });
  });

  it("reads a ReadableStream, which isn't async iterable in every browser", async () => {
    const stream = new ReadableStream<string>({
      start(controller) {
        controller.enqueue("a ");
        controller.enqueue("b");
        controller.close();
      },
    });
    const session = createChatSession({ onSend: () => stream, update: "sync" });

    session.send({ text: "go" });
    await settle();

    expect(last(session).content).toBe("a b");
  });

  it("starts over with reset, and ignores a reply still arriving", async () => {
    const reply = controlled();
    const session = createChatSession({
      onSend: () => reply.iterate,
      update: "sync",
    });
    session.send({ text: "go" });

    session.reset();
    reply.push("late");
    await settle();

    expect(get(session)).toEqual({ messages: [], all: [], status: "ready" });
  });
});
