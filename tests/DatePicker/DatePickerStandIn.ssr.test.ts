// @vitest-environment node
import { renderSSR } from "../utils/ssr";
import DatePickerStandIn from "./DatePickerStandIn.test.svelte";

/** The tags and classes, without the label: it is hidden and takes no room. */
function outline(element: Element | null | undefined): string {
  if (!element) return "";
  const classes = [...element.classList].filter((name) =>
    name.startsWith("bx--"),
  );
  const children = [...element.children]
    .filter((child) => child.tagName !== "LABEL")
    .map(outline);
  if (element.tagName.toLowerCase() === "svg") children.length = 0;
  return `<${element.tagName.toLowerCase()} ${classes.sort().join(" ")}>${children.join("")}`;
}

it.each([
  { size: "md" },
  { size: "sm", range: true },
  { disabled: true },
  { readonly: true },
] as const)("has the markup of a DatePicker with %o", (props) => {
  const { document } = renderSSR(DatePickerStandIn, props);
  const [real, standIn] = ["#real", "#stand-in"].map((id) =>
    outline(document.querySelector(id)?.firstElementChild),
  );
  expect(real).toContain("bx--date-picker__input");
  expect(standIn).toBe(real);
});
