// @vitest-environment node
import { renderSSR } from "../utils/ssr";
import ConditionBuilder from "./ConditionBuilder.test.svelte";

it("renders the conditions on the server, named by their words", () => {
  const { document } = renderSSR(ConditionBuilder);
  const names = [...document.querySelectorAll('[role="group"]')].map((group) =>
    group.getAttribute("aria-label"),
  );
  expect(names).toEqual([
    null,
    "Amount at least €3,000",
    "Known for at most 2 days",
    "Group, any of these",
    "Name check is Close match or No match",
    "Device is New",
  ]);
});
