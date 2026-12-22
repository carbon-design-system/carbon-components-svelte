/**
 * Writes scripts/lib/carbon-v11.json: the Carbon v11 values the syntax
 * tokens are built from and the tests compare against. Installs the
 * packages in a temporary folder, so the repo needs none of them. Run it to
 * take a Carbon upgrade, then `bun run build:syntax-tokens`.
 *
 *   bun run build:carbon-v11
 */
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { $ } from "bun";

const OUT_FILE = path.join(import.meta.dir, "lib/carbon-v11.json");
const PACKAGES = ["@carbon/colors", "@carbon/themes", "@carbon/type"];
const THEMES = ["white", "g10", "g90", "g100"];
const FLUID_STYLE = /^fluid(?:Heading|Paragraph|Quotation|Display)\d+$/;

const dir = await mkdtemp(path.join(tmpdir(), "carbon-v11-"));
try {
  await Bun.write(path.join(dir, "package.json"), "{}");
  await $`bun add --ignore-scripts ${PACKAGES}`.cwd(dir).quiet();
  const load = (name: string) => import(Bun.resolveSync(name, dir));
  const [colors, themes, type] = await Promise.all(PACKAGES.map(load));
  const versions = await Promise.all(
    PACKAGES.map(async (name) => {
      const file = path.join(dir, "node_modules", name, "package.json");
      return [name, (await Bun.file(file).json()).version];
    }),
  );

  const syntax = Object.keys(themes.white)
    .filter((key) => key.startsWith("syntax"))
    .map((key) => [
      themes.formatTokenName(key).replace("syntax-", ""),
      Object.fromEntries(THEMES.map((theme) => [theme, themes[theme][key]])),
    ]);
  const fluidType = Object.entries(type).filter(([key]) =>
    FLUID_STYLE.test(key),
  );

  const data = {
    versions: Object.fromEntries(versions),
    syntax: Object.fromEntries(syntax),
    colors: colors.colors,
    hoverColors: colors.hoverColors,
    fluidType: Object.fromEntries(fluidType),
  };
  await Bun.write(OUT_FILE, `${JSON.stringify(data, null, 2)}\n`);
  await $`bun fmt ${OUT_FILE}`.quiet();
  console.log("[build-carbon-v11] wrote scripts/lib/carbon-v11.json");
} finally {
  await rm(dir, { recursive: true, force: true });
}
