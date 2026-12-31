// @vitest-environment node
import { renderSSR } from "../utils/ssr";
import FieldRepeater from "./FieldRepeater.test.svelte";

it("FieldRepeater names each entry by its heading in the server's HTML", () => {
  const { document } = renderSSR(FieldRepeater);
  const entries = [
    ...document.querySelectorAll('[data-field-repeater="entry"]'),
  ];
  const names = entries.map(
    (entry) =>
      document.getElementById(entry.getAttribute("aria-labelledby") ?? "")
        ?.textContent,
  );
  expect(names).toEqual(["Lena", "Tomasz", "Ines"]);
});

it("FieldRepeater closes its entries in the server's HTML, except one with errors", () => {
  const { document } = renderSSR(FieldRepeater, {
    config: {
      collapsible: true,
      errorCountOf: ({ name }: { name: string }) => (name === "Ines" ? 1 : 0),
    },
  });
  const fields = [...document.querySelectorAll(".bx--field-repeater__fields")];
  expect(fields.map((node) => node.hasAttribute("hidden"))).toEqual([
    true,
    true,
    false,
  ]);
});
