import type { CarbonTheme } from "carbon-components-svelte/src/Theme/Theme.svelte";
import type { PackageManager } from "./store";

export type InstallCmds = Record<PackageManager, string>;

function installCmdsFor(pkg: string, dev = false): InstallCmds {
  return {
    npm: dev ? `npm i -D ${pkg}` : `npm i ${pkg}`,
    pnpm: dev ? `pnpm add -D ${pkg}` : `pnpm add ${pkg}`,
    yarn: dev ? `yarn add -D ${pkg}` : `yarn add ${pkg}`,
    bun: dev ? `bun add -D ${pkg}` : `bun add ${pkg}`,
  };
}

export const installCmds = installCmdsFor("carbon-components-svelte");

export const preprocessInstallCmds = installCmdsFor(
  "carbon-preprocess-svelte",
  true,
);

export const usageExample = `<script>
  import { Button } from "carbon-components-svelte";
</script>

<Button>Hello Carbon</Button>`;

export const eventExample = `<Select labelText="Region" on:update={(event) => console.log(event.detail)}>
  <SelectItem value="eu-de" text="Frankfurt" />
</Select>`;

export const eventWarningConfig = `// vite.config.js
import { svelte } from "@sveltejs/vite-plugin-svelte";

export default {
  plugins: [
    svelte({
      compilerOptions: {
        warningFilter: (warning) =>
          warning.code !== "event_directive_deprecated",
      },
    }),
  ],
};`;

export const eventWarningCheck =
  "svelte-check --compiler-warnings event_directive_deprecated:ignore";

export const dynamicThemeCss = `import "carbon-components-svelte/css/all.css";`;

export const iconsInstallCmds = installCmdsFor("carbon-icons-svelte");

export const pictogramsInstallCmds = installCmdsFor("carbon-pictograms-svelte");

export function iconsExample(size: number) {
  const usage = size === 16 ? "<Add />" : `<Add size={${size}} />`;

  return `<script>
  import Add from "carbon-icons-svelte/lib/Add.svelte";
</script>

${usage}`;
}

export function pictogramsExample(size: number) {
  const usage =
    size === 64 ? "<Cloud />" : `<Cloud width={${size}} height={${size}} />`;

  return `<script>
  import Cloud from "carbon-pictograms-svelte/lib/Cloud.svelte";
</script>

${usage}`;
}

export const sveltekitConfig = `// vite.config.js
import adapter from "@sveltejs/adapter-static";
import { sveltekit } from "@sveltejs/kit/vite";
import { vitePreprocess } from "@sveltejs/vite-plugin-svelte";
import { optimizeCss, optimizeImports } from "carbon-preprocess-svelte";

export default {
  plugins: [
    sveltekit({
      preprocess: [vitePreprocess(), optimizeImports()],
      adapter: adapter(),
    }),
    optimizeCss(),
  ],
};`;

export const viteConfig = `// vite.config.js
import { svelte, vitePreprocess } from "@sveltejs/vite-plugin-svelte";
import { optimizeCss, optimizeImports } from "carbon-preprocess-svelte";

export default {
  plugins: [
    svelte({
      preprocess: [vitePreprocess(), optimizeImports()],
    }),
    optimizeCss(),
  ],
};`;

export const rollupConfig = `// rollup.config.js
import svelte from "rollup-plugin-svelte";
import { optimizeCss, optimizeImports } from "carbon-preprocess-svelte";

const production = !process.env.ROLLUP_WATCH;

export default {
  plugins: [
    svelte({
      preprocess: [optimizeImports()],
      // Svelte 5.62+ warns on the legacy syntax the library keeps for Svelte 3 and 4.
      onwarn: (warning, handler) => {
        if (warning.filename?.includes("node_modules")) return;
        handler(warning);
      },
    }),
    production && optimizeCss(),
  ],
};`;

export const webpackConfig = `// webpack.config.mjs
import { OptimizeCssPlugin, optimizeImports } from "carbon-preprocess-svelte";

export default {
  module: {
    rules: [
      {
        test: /\\.svelte$/,
        use: {
          loader: "svelte-loader",
          options: {
            preprocess: [optimizeImports()],
            // Svelte 5.62+ warns on the legacy syntax the library keeps for Svelte 3 and 4.
            onwarn: (warning, handler) => {
              if (warning.filename?.includes("node_modules")) return;
              handler(warning);
            },
          },
        },
      },
    ],
  },
  plugins: [new OptimizeCssPlugin()],
};`;

export const optimizeComponentsConfig = `// vite.config.js
import { svelte } from "@sveltejs/vite-plugin-svelte";
import {
  optimizeComponents,
  optimizeCss,
  optimizeImports,
} from "carbon-preprocess-svelte";

export default {
  plugins: [
    optimizeComponents(),
    svelte({ preprocess: [optimizeImports()] }),
    optimizeCss({ propAware: true }),
  ],
};`;

export const preprocessors = [
  {
    title: "optimizeImports",
    body: "Rewrites barrel imports to direct source paths, dramatically cutting cold build and HMR times.",
  },
  {
    title: "optimizeCss",
    body: "Tree-shakes unused Carbon CSS at build time, often removing over 60% of the stylesheet from production bundles.",
  },
  {
    title: "optimizeComponents",
    body: "Rewrites Carbon components for the props your app passes, often removing 18–27% of the JavaScript from production bundles.",
  },
] as const;

export function themeCssImport(theme: CarbonTheme) {
  return `import "carbon-components-svelte/css/${theme}.css";`;
}

export function themeToggle(theme: CarbonTheme) {
  return `<script>
  import { Theme } from "carbon-components-svelte";

  let theme = "${theme}"; // "white" | "g10" | "g80" | "g90" | "g100"
</script>

<Theme bind:theme />`;
}

export function themeHtml(theme: CarbonTheme) {
  return `<html theme="${theme}">`;
}
