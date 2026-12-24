// @vitest-environment node
import NumberInput from "carbon-components-svelte/NumberInput/NumberInput.svelte";
import { renderSSR } from "../utils/ssr";

describe("suffix server render", () => {
  it("makes room for the text before it can be measured", () => {
    const { document } = renderSSR(NumberInput, { suffix: "GiB" });
    const style = document
      .querySelector(".bx--number__input-wrapper")
      ?.getAttribute("style");

    expect(style).toMatch(/--ccs-suffix-width:\s*1\.5rem/);
    expect(style).not.toContain("--ccs-prefix-width");
  });
});
