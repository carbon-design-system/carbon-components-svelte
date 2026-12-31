// @vitest-environment node
import HeaderSwitcher from "carbon-components-svelte/UIShell/HeaderSwitcher.svelte";
import { matchWords } from "carbon-components-svelte/utils/match-words.js";
import { renderSSR } from "../utils/ssr";

test("renders an open HeaderSwitcher with items on the server", () => {
  const items = Array.from({ length: 200 }, (_, i) => ({
    id: i,
    text: `Account ${i}`,
  }));
  const { document } = renderSSR(HeaderSwitcher, {
    isOpen: true,
    items,
    selectedId: 1,
    search: matchWords,
  });

  expect(document.querySelector("button")?.textContent).toContain("Account 1");
  expect(document.querySelector('[role="combobox"]')).not.toBeNull();
  const options = document.querySelectorAll('[role="option"]');
  expect(options.length).toBeGreaterThan(0);
  expect(options.length).toBeLessThan(50);
});
