// @vitest-environment node
import { testWorkers } from "../../scripts/lib/test-workers";

const GIB = 1024 ** 3;

describe("testWorkers", () => {
  it.each([
    { cores: 8, gib: 8, workers: 2 },
    { cores: 8, gib: 64, workers: 4 },
    { cores: 1, gib: 2, workers: 1 },
  ])("runs $workers on $cores cores and $gib GiB", (machine) => {
    expect(testWorkers(machine.cores, machine.gib * GIB)).toBe(machine.workers);
  });
});
