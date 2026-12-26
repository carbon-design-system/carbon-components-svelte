const GIB = 1024 ** 3;

/**
 * How many `bun test` workers a local run starts. A worker per core makes
 * an 8-core Mac's four efficiency cores run DOM tests past their timeout,
 * and needs more memory than a small one has left.
 */
export function testWorkers(cores: number, memoryBytes: number): number {
  return Math.max(
    1,
    Math.min(Math.floor(cores / 2), Math.floor(memoryBytes / (4 * GIB))),
  );
}
