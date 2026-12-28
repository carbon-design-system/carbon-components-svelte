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

it("shows the value of a field that loads later", () => {
  const { document } = renderSSR(ConditionBuilder, {
    value: {
      match: "all",
      items: [
        { field: "name", operator: "in", value: ["Close match", "No match"] },
        { field: "opened", operator: "gte", value: "2026-12-01" },
        { field: "opened", operator: "lte", value: "" },
      ],
    },
  });
  const values = [
    ...document.querySelectorAll(".bx--condition-builder__cell--value"),
  ].map(
    (cell) =>
      cell.querySelector("input")?.value ??
      cell.querySelector(".bx--list-box__label")?.textContent?.trim(),
  );
  expect(values).toEqual(["Close match or No match", "12/01/2026", ""]);
});
