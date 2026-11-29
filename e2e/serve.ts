/**
 * Serves the fixture build (e2e/build.ts) on `--port`, as Playwright's web
 * server does in CI (playwright.config.ts). Every file is read once, at
 * startup, into a static route, so a request costs no disk read: rebuild,
 * then restart, to serve new output.
 *
 *   bun e2e/serve.ts --port 4173 [--dir e2e/fixtures/dist]
 */
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";

const { values } = parseArgs({
  options: {
    port: { type: "string", default: "4173" },
    dir: { type: "string" },
  },
});
const dir = path.resolve(
  values.dir ?? path.join(import.meta.dirname, "fixtures/dist"),
);
if (!fs.existsSync(dir)) {
  throw new Error(`No build at ${dir}: run \`bun e2e/build.ts\` first`);
}

const routes: Record<string, Response> = {};
for (const file of new Bun.Glob("**/*").scanSync(dir)) {
  const url = `/${file.split(path.sep).join("/")}`;
  const body = Bun.file(path.join(dir, file));
  routes[url] = new Response(await body.bytes(), {
    headers: { "Content-Type": body.type },
  });
}
if (routes["/index.html"]) routes["/"] = routes["/index.html"];

const server = Bun.serve({
  port: Number(values.port),
  routes,
  fetch: () => new Response("Not found", { status: 404 }),
});

console.log(`Serving ${path.relative(process.cwd(), dir)} at ${server.url}`);
