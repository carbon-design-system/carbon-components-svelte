import { render, screen, within } from "@testing-library/svelte";
import Add from "carbon-icons-svelte/lib/Add.svelte";
import BreadcrumbProps from "./Breadcrumb.props.test.svelte";

describe("Breadcrumb separator", () => {
  it.each([
    ["defaults to a slash", {}, "'/'"],
    ["takes a character", { separator: "→" }, "'→'"],
    ["escapes a backslash", { separator: "\\" }, "'\\\\'"],
    ["escapes a quote", { separator: "'" }, "'\\''"],
  ])("%s in the quoted custom property", (_, props, expected) => {
    render(BreadcrumbProps, { props });

    const nav = screen.getByRole("navigation", { name: "Breadcrumb" });
    const list = within(nav).getByRole("list");
    expect(list.style.getPropertyValue("--ccs-separator")).toBe(expected);
  });

  it("renders a component separator as a decorative DOM node, suppressing the CSS pseudo-element", () => {
    render(BreadcrumbProps, { props: { separator: Add } });

    const nav = screen.getByRole("navigation", { name: "Breadcrumb" });
    const list = within(nav).getByRole("list");
    expect(list).toHaveClass("bx--breadcrumb--separator-icon");
    expect(list.style.getPropertyValue("--ccs-separator")).toBe("''");

    const separators = document.querySelectorAll(
      ".bx--breadcrumb-item__separator",
    );
    expect(separators).toHaveLength(2);

    for (const separator of separators) {
      expect(separator).toHaveAttribute("aria-hidden", "true");
      expect(separator.querySelector("svg")).toBeInTheDocument();
    }
  });

  it("swaps between a text and a component separator after mount", async () => {
    const { rerender } = render(BreadcrumbProps);
    const separators = () =>
      document.querySelectorAll(".bx--breadcrumb-item__separator");
    expect(separators()).toHaveLength(0);

    await rerender({ separator: Add });
    expect(separators()).toHaveLength(2);

    await rerender({ separator: "→" });
    expect(separators()).toHaveLength(0);
  });

  it("marks the skeleton for a component separator", () => {
    render(BreadcrumbProps, {
      props: { separator: Add, withSkeleton: true },
    });

    expect(document.querySelector(".bx--skeleton.bx--breadcrumb")).toHaveClass(
      "bx--breadcrumb--separator-icon",
    );
  });
});
