/**
 * Renders a fixture component on the server and prints its bodies as a
 * JSON array, one per props argument, or one render with no props:
 *
 *   bun e2e/render.ts MasonrySsrFixture.svelte '{"native":true}'
 *
 * Playwright runs the tests in Node, so e2e/helpers/ssr.ts runs this with
 * Bun, whose svelte-bun plugin compiles the fixture for the server.
 */
import path from "node:path";
import { svelte } from "svelte-bun";
import { carbonAlias } from "../scripts/lib/carbon-alias.ts";
import { FIXTURES, svelteOptions } from "./build.ts";

const [fixture, ...props] = process.argv.slice(2);
if (!fixture) {
  throw new Error("Usage: bun e2e/render.ts <Fixture.svelte> [props JSON...]");
}

// Svelte's development checks, as a dev server renders with. Its runtime
// reads them from `NODE_ENV` when no `development` condition is set, and
// svelte-bun compiles the fixture with them on: a runtime without them
// can't render that output.
process.env.NODE_ENV = "development";
Bun.plugin(carbonAlias);
Bun.plugin(svelte({ ...svelteOptions, side: "server", production: false }));

const { render } = await import("svelte/server");
const { default: Component } = await import(path.join(FIXTURES, fixture));
const bodies = (props.length > 0 ? props : ["{}"]).map(
  (json) => render(Component, { props: JSON.parse(json) }).body,
);
process.stdout.write(JSON.stringify(bodies));
