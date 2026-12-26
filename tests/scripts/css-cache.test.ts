// @vitest-environment node
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { compileCached, hashScss } from "../../scripts/lib/css-cache";

let root: string;
beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), "css-cache-"));
});
afterEach(() => {
  fs.rmSync(root, { recursive: true, force: true });
});

function checkout(name: string, source: string): string {
  const dir = path.join(root, name);
  fs.mkdirSync(dir);
  fs.writeFileSync(path.join(dir, "all.scss"), source);
  return dir;
}

function build(cssDir: string, compile: () => Promise<{ css: string }>) {
  return compileCached("all.scss", {
    cssDir,
    sourceHash: hashScss(cssDir),
    style: "expanded",
    cacheDir: path.join(root, "cache"),
    compile,
  });
}

describe("compileCached", () => {
  it("compiles once for checkouts with the same sources", async () => {
    const compile = vi.fn(() => Promise.resolve({ css: "a{}" }));
    const [first, second] = [checkout("one", "a{}"), checkout("two", "a{}")];
    expect(
      await Promise.all([build(first, compile), build(second, compile)]),
    ).toEqual(["a{}", "a{}"]);
    expect(compile).toHaveBeenCalledTimes(1);

    await build(checkout("edited", "b{}"), compile);
    expect(compile).toHaveBeenCalledTimes(2);
  });

  it("doesn't keep a compile whose sources changed meanwhile", async () => {
    const dir = checkout("one", "a{}");
    await build(dir, () => {
      fs.writeFileSync(path.join(dir, "all.scss"), "b{}");
      return Promise.resolve({ css: "b{}" });
    });
    const compile = () => Promise.resolve({ css: "a{}" });
    expect(await build(checkout("two", "a{}"), compile)).toBe("a{}");
  });

  it("takes over the lock of a process that is gone", async () => {
    const dir = checkout("one", "a{}");
    const gone = Bun.spawnSync(["true"]).pid;
    const compile = vi.fn(() => {
      const [lock] = fs.readdirSync(path.join(root, "cache"));
      fs.writeFileSync(path.join(root, "cache", lock), String(gone));
      return Promise.reject(new Error("killed"));
    });
    await expect(build(dir, compile)).rejects.toThrow("killed");
    expect(fs.readdirSync(path.join(root, "cache"))).toHaveLength(1);

    expect(await build(dir, () => Promise.resolve({ css: "a{}" }))).toBe("a{}");
  });
});
