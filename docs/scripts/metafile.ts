import type { BuildOutput } from "bun";

type Output = {
  entryPoint?: string;
  imports: { path: string; kind: string }[];
};

export type Outputs = Map<string, Output>;

/** A build's outputs, by path from `outdir`. */
export function readOutputs(result: BuildOutput): Outputs {
  const { outputs } = result.metafile as unknown as {
    outputs: Record<string, Output>;
  };
  return new Map(
    Object.entries(outputs).map(([key, output]) => [
      key.replace(/^\.\//, ""),
      output,
    ]),
  );
}

/**
 * The chunks that load with `start`: its static imports, theirs, and the
 * lazy ones `isLoaded` accepts.
 */
export function loadedChunks(
  outputs: Outputs,
  start: string,
  isLoaded: (chunk: string) => boolean = () => false,
): Set<string> {
  const seen = new Set<string>();
  const stack = [start];
  while (stack.length > 0) {
    const chunk = stack.pop() as string;
    if (seen.has(chunk)) continue;
    seen.add(chunk);
    for (const { path, kind } of outputs.get(chunk)?.imports ?? []) {
      const target = path.replace(/^\.\//, "");
      if (!target.endsWith(".js")) continue;
      if (kind === "import-statement" || isLoaded(target)) stack.push(target);
    }
  }
  return seen;
}
