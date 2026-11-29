// `bun run test` preloads it for the server-render and hydration tests
// (`*.ssr.test.ts`, `*.hydrate.test.ts`, `utils/ssr.test.ts`), without
// `--conditions=browser`. svelte-bun compiles every component in a process
// for one side, so they run in a `bun test` of their own.
import { svelte } from "svelte-bun";
import "./globals.ts";

await Bun.plugin(svelte({ side: "server" }));
