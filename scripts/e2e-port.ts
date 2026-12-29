import path from "node:path";

/**
 * Prints the port `bun run e2e` serves the fixtures on. Each checkout has
 * its own: on one port, a run stops the warm server of the checkout that ran
 * before it, and fails while that checkout's run is still going.
 */
const FIRST = 20_000;
const COUNT = 2000;

const root = path.join(import.meta.dir, "..");
console.log(
  process.env.CI ? 4173 : FIRST + Number(Bun.hash(root) % BigInt(COUNT)),
);
