// @vitest-environment node
import { renderSSR } from "../utils/ssr";
import TokenSearch from "./TokenSearch.test.svelte";

it("renders the text of its filters and how it was read", () => {
  const { document } = renderSSR(TokenSearch, {
    filters: [{ key: "status", op: "eq", values: ["h"] }],
    resultCount: 4,
  });
  expect(document.querySelector("input")).toHaveAttribute(
    "value",
    "status:held",
  );
  expect(document.querySelector(".bx--token-search__line")).toHaveTextContent(
    "Status: Held: 4 results",
  );
  expect(document.querySelector(".bx--token-search__layer")).toHaveAttribute(
    "hidden",
  );
});
