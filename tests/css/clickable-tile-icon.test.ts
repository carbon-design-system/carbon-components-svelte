// @vitest-environment node
import { parseRules } from "crassus";
import { compileEntry } from "./compile";

// ClickableTile's `icon` reads v11's `icon-interactive`, and `icon-disabled`
// on a disabled tile.

const ICON = ".bx--tile--clickable .bx--tile--icon";
const DISABLED_ICON = ".bx--tile--clickable.bx--link--disabled .bx--tile--icon";

describe("ClickableTile icon", () => {
  it("fills with icon-interactive, and icon-disabled when disabled", async () => {
    const rules = parseRules(await compileEntry("all.scss"));
    const fill = (selector: string) =>
      rules
        .filter((r) => r.selector === selector && r.context === "")
        .map((r) => r.decls.get("fill"));

    expect(fill(ICON)).toEqual(["var(--cds-icon-interactive)"]);
    expect(fill(DISABLED_ICON)).toEqual(["var(--cds-icon-disabled)"]);
  }, 30_000);
});
