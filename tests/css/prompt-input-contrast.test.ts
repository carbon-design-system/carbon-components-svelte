// @vitest-environment node
import { contrast, THEMES, themeTokens } from "./helpers";

// An attachment chip sits on $layer-accent (#e0e0e0 in White and Gray 10),
// where $text-error (#da1e28) falls to 3.79:1. Small error text needs 4.5:1.
const CHIP = ".bx--prompt-input__chip";
const ERROR_META = ".bx--prompt-input__chip--error .bx--prompt-input__chip-meta";

describe("PromptInput attachment chip error contrast", () => {
  it.each(THEMES)(
    "error text passes AA (4.5:1) on the chip background in %s",
    async (name) => {
      const { rules, themes } = await themeTokens();
      const tokens = themes[name];
      const decl = (selector: string, prop: string) => {
        const rule = rules.find(
          (r) => r.selector === selector && r.context === "",
        );
        const value = rule?.decls.get(prop);
        expect(value, `${selector} { ${prop} }`).toBeDefined();
        return String(value);
      };
      const resolve = (value: string): string => {
        const token = value.match(/^var\((--[\w-]+)(?:,[^)]+)?\)$/)?.[1];
        return token ? resolve(tokens[token]) : value;
      };

      const background = resolve(decl(CHIP, "background-color"));
      const color = resolve(decl(ERROR_META, "color"));
      expect(background, CHIP).toMatch(/^#[\da-f]{6}$/);
      expect(color, ERROR_META).toMatch(/^#[\da-f]{6}$/);
      expect(
        contrast(color, background),
        `${color} on ${CHIP} ${background}`,
      ).toBeGreaterThanOrEqual(4.5);
    },
    30_000,
  );
});
