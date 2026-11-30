/**
 * Keeps an on-disk cache to what builds still read: a hit marks its entry
 * read, and an entry no build has read for a week goes. Content-keyed
 * caches never overwrite an entry, so without this they only grow.
 */
import fs from "node:fs";
import path from "node:path";

const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_AGE_MS = 7 * DAY_MS;
const MARKER = ".pruned";

/** Marks `file` read; at most once a day, as the write costs a read. */
export function markRead(file: string): void {
  try {
    const now = Date.now();
    if (now - fs.statSync(file).mtimeMs > DAY_MS) {
      fs.utimesSync(file, now / 1000, now / 1000);
    }
  } catch {
    // Gone, or read-only: it ages out sooner.
  }
}

/** Removes the entries in `dir` unread for a week; once a day per `dir`. */
export function pruneUnread(dir: string): void {
  const marker = path.join(dir, MARKER);
  const now = Date.now();
  try {
    if (now - fs.statSync(marker).mtimeMs < DAY_MS) return;
  } catch {
    // No marker yet: prune, then write it.
  }
  let names: string[];
  try {
    names = fs.readdirSync(dir);
  } catch {
    return;
  }
  for (const name of names) {
    if (name === MARKER) continue;
    const file = path.join(dir, name);
    try {
      const stat = fs.statSync(file);
      if (stat.isFile() && now - stat.mtimeMs > MAX_AGE_MS) fs.rmSync(file);
    } catch {
      // Removed by a parallel build.
    }
  }
  try {
    fs.writeFileSync(marker, "");
  } catch {
    // Read-only: prunes again next time.
  }
}
