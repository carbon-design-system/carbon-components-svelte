// @vitest-environment node
import { renderSSR } from "../utils/ssr";
import SelectableTagGroupTest from "./SelectableTagGroup.test.svelte";

describe("SelectableTagGroup on the server", () => {
  it("has the selection and one tab stop", () => {
    const { document } = renderSSR(SelectableTagGroupTest, {
      selected: ["waiting", "closed"],
    });
    const texts = (selector: string) =>
      [...document.querySelectorAll(selector)].map((node) =>
        node.textContent?.trim(),
      );
    expect(texts('[aria-pressed="true"]')).toEqual(["waiting", "closed"]);
    expect(texts('[tabindex="0"]')).toEqual(["waiting"]);
  });
});
