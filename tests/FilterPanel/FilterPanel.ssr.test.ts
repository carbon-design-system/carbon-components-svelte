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
