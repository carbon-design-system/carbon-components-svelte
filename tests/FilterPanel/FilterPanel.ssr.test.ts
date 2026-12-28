// @vitest-environment node
import { renderSSR } from "../utils/ssr";
import FilterPanel from "./FilterPanel.test.svelte";

it("renders the filters beside the list, with the choices and their tags", () => {
  const { document } = renderSSR(FilterPanel, {
    filters: [{ key: "bank", op: "eq", values: ["Baltica"] }],
  });
  const region = document.querySelector("aside.bx--filter-flyout");
  expect(region).toHaveAttribute("aria-label", "Filters");
  expect(
    region?.querySelector<HTMLInputElement>('input[value="Baltica"]'),
  ).toHaveAttribute("checked");
  expect(document.querySelector("main .bx--tag__label")).toHaveTextContent(
    "Bank: Baltica",
  );
});

it("shows the dates of a facet whose fields load later", () => {
  const { document } = renderSSR(FilterPanel, {
    filters: [{ key: "due", op: "gte", values: ["2026-12-14"] }],
  });
  const dates = [
    ...document.querySelectorAll<HTMLInputElement>(".bx--date-picker__input"),
  ].map((date) => date.value || date.placeholder);
  expect(dates).toEqual(["2026-12-14", "To"]);
});
