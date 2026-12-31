// @vitest-environment node
import { renderSSR } from "../utils/ssr";
import SearchMatches from "./SearchMatches.test.svelte";

it("renders the count on the server, alone and in an ActionBar", () => {
  for (const bar of [false, true]) {
    const { document } = renderSSR(SearchMatches, {
      bar,
      count: 17,
      position: 3,
    });
    expect(document.querySelector("[role=status]")?.textContent?.trim()).toBe(
      "3 of 17",
    );
  }
});
