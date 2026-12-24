export function readStream<T>(
  stream: ReadableStream<T>,
): AsyncGenerator<T, void, undefined>;
