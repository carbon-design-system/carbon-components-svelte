// @vitest-environment node
import { renderSSR } from "../utils/ssr";
import ListDetail from "./ListDetail.test.svelte";

it("ListDetail has the list and the open details in the server's HTML", () => {
  const { document } = renderSSR(ListDetail, {
    ids: [0, 1, 2],
    selectedId: 1,
    detailText: "Slow network",
    heading: "Slow network",
  });
  const names = [...document.querySelectorAll('[role="region"]')].map((node) =>
    node.getAttribute("aria-label"),
  );
  expect(names).toEqual(["Requests", "Slow network"]);
  expect(document.querySelector('[aria-current="true"]')?.textContent).toBe(
    "Request 1",
  );
});
