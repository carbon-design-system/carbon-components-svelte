// @ts-check

/**
 * Read a stream one piece at a time. Not every browser can iterate a
 * `ReadableStream`. Leaving the loop early closes the stream.
 * @template T
 * @param {ReadableStream<T>} stream
 * @returns {AsyncGenerator<T, void, undefined>}
 */
export async function* readStream(stream) {
  const reader = stream.getReader();
  try {
    for (;;) {
      // eslint-disable-next-line no-await-in-loop -- one piece at a time
      const { done, value } = await reader.read();
      if (done) return;
      yield value;
    }
  } finally {
    reader.cancel().catch(() => {});
  }
}
