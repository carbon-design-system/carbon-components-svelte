// @ts-check
import { readStream } from "./read-stream.js";

const WORDS = /\S+\s*/g;
const EVENT_END = /\r\n\r\n|\n\n|\r\r/;
const LINE_END = /\r\n|\n|\r/;
const LEADING_SPACE = /^ /;

function abortError() {
  return new DOMException("The reply was stopped", "AbortError");
}

/**
 * @param {number} ms
 * @param {AbortSignal} [signal]
 */
function sleep(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(abortError());
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve(undefined);
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(abortError());
    };
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

/** @type {typeof import("./chat-adapters.js").fakeChatStream} */
export async function* fakeChatStream(text, options = {}) {
  const {
    wordsPerChunk = 3,
    intervalMs = 16,
    startDelayMs = 0,
    status,
    sources = [],
    failAfter,
    signal,
  } = options;
  if (startDelayMs > 0) await sleep(startDelayMs, signal);
  if (status) yield { type: "status", text: status };
  const words = text.match(WORDS) ?? [];
  let count = 0;
  for (let at = 0; at < words.length; at += wordsPerChunk) {
    if (signal?.aborted) throw abortError();
    if (failAfter !== undefined && count >= failAfter) {
      throw new Error("The connection was lost");
    }
    yield words.slice(at, at + wordsPerChunk).join("");
    count++;
    // eslint-disable-next-line no-await-in-loop -- the pause between chunks
    await sleep(intervalMs, signal);
  }
  for (const source of sources) yield { type: "source", ...source };
}

/** @type {typeof import("./chat-adapters.js").textStream} */
export async function* textStream(response) {
  if (!response.ok) {
    throw new Error(`The request failed with ${response.status}`);
  }
  if (!response.body) return;
  const decoder = new TextDecoder();
  for await (const bytes of readStream(response.body)) {
    const text = decoder.decode(bytes, { stream: true });
    if (text) yield text;
  }
  const rest = decoder.decode();
  if (rest) yield rest;
}

/** @type {typeof import("./chat-adapters.js").sseStream} */
export async function* sseStream(response, { parse } = {}) {
  let buffer = "";
  for await (const text of textStream(response)) {
    buffer += text;
    // Events end at a blank line, in any of the three line endings.
    const events = buffer.split(EVENT_END);
    buffer = events.pop() ?? "";
    for (const event of events) {
      const data = event
        .split(LINE_END)
        .filter((line) => line.startsWith("data:"))
        .map((line) => line.slice(5).replace(LEADING_SPACE, ""))
        .join("\n");
      if (!data) continue;
      if (data === "[DONE]") return;
      const chunk = parse ? parse(data) : /** @type {any} */ (data);
      if (chunk !== undefined) yield chunk;
    }
  }
}
