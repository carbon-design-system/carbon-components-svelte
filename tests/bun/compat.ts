// The first preload of the Svelte 3 and 4 harnesses (tests-svelte{3,4}/
// bunfig.toml), which run from their own directory: svelte-bun compiles with
// that directory's Svelte, and resolves `svelte` from it for every file.
// This is `svelte-bun/register`, without the compiler's warnings: src/'s
// `svelte-ignore` comments use Svelte 5's names, so Svelte 3 and 4 warn on
// what they mean to silence, in every file that renders the component.
import { svelte } from "svelte-bun";
import "./globals.ts";

// `cache`: each isolated test file would otherwise compile every component
// it imports again, and Svelte 3 and 4 also strip TypeScript first.
await Bun.plugin(svelte({ onwarn: () => {}, cache: true }));
