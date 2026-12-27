// @depends-on e2e/render.ts
import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const RENDER = fileURLToPath(new URL("../render.ts", import.meta.url));

/**
 * The server render of a fixture in e2e/fixtures, by file name: the body
 * for each props object, rendered by e2e/render.ts.
 */
export async function renderOnServer(
  fixture: string,
  ...props: Record<string, unknown>[]
): Promise<string[]> {
  const { stdout } = await promisify(execFile)(
    process.execPath,
    [RENDER, fixture, ...props.map((p) => JSON.stringify(p))],
    { maxBuffer: 64 * 1024 * 1024 },
  );
  return JSON.parse(stdout);
}
