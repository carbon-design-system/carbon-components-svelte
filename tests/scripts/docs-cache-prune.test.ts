// @vitest-environment node
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { markRead, pruneUnread } from "../../docs/scripts/cache-prune";

const DAY_S = 24 * 60 * 60;

function entry(dir: string, name: string, ageDays: number) {
  const file = path.join(dir, name);
  fs.writeFileSync(file, "");
  const at = Date.now() / 1000 - ageDays * DAY_S;
  fs.utimesSync(file, at, at);
  return file;
}

let dir: string;
beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "docs-cache-prune-"));
});
afterEach(() => {
  fs.rmSync(dir, { recursive: true, force: true });
});

test("removes entries unread for a week, once a day", () => {
  const stale = entry(dir, "stale", 8);
  const fresh = entry(dir, "fresh", 6);
  pruneUnread(dir);
  expect(fs.existsSync(stale)).toBe(false);
  expect(fs.existsSync(fresh)).toBe(true);

  const later = entry(dir, "later", 8);
  pruneUnread(dir);
  expect(fs.existsSync(later)).toBe(true);
});

test("a read keeps an entry", () => {
  const read = entry(dir, "read", 8);
  markRead(read);
  pruneUnread(dir);
  expect(fs.existsSync(read)).toBe(true);
});
