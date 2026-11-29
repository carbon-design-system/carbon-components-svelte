// `bun run test` preloads it for the jsdom tests, with
// `--conditions=browser` so `svelte` resolves to its client build, as
// Vitest's `resolve.conditions` does.
import { svelte } from "svelte-bun";
import "./globals.ts";

await Bun.plugin(svelte({ side: "client" }));
