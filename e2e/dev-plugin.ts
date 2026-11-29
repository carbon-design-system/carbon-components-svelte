/**
 * The dev server's plugins, as one: e2e/bunfig.toml's `[serve.static]`
 * loads this module's default export, and passes no options.
 */
import type { BunPlugin } from "bun";
import { svelte } from "svelte-bun";
import { svelteOptions } from "./build.ts";
import { fixturePlugins } from "./bun-plugins.ts";

const plugins = [...fixturePlugins, svelte(svelteOptions)];

const devPlugin: BunPlugin = {
  name: "e2e-fixtures",
  async setup(build) {
    for (const plugin of plugins) {
      // In order: the first plugin to resolve a path wins.
      await plugin.setup(build);
    }
  },
};

// eslint-disable-next-line import/no-default-export -- bunfig's [serve.static] plugins loads a module's default export
export { devPlugin as default };
