import { render, screen, within } from "@testing-library/svelte";
import ThemeGrid from "./ThemeGrid.test.svelte";

const names = () =>
  screen
    .getAllByRole("group")
    .map((group) =>
      document
        .getElementById(group.getAttribute("aria-labelledby") ?? "")
        ?.textContent?.trim(),
    );

describe("ThemeGrid", () => {
  it("shows the content once in each theme, named after it", () => {
    render(ThemeGrid);

    expect(names()).toEqual([
      "White",
      "Gray 10",
      "Gray 80",
      "Gray 90",
      "Gray 100",
    ]);
    const dark = screen.getByRole("group", { name: "Gray 100" });
    expect(
      within(dark).getByLabelText("g100 background").closest(".bx--g100"),
    ).toBe(dark);
    // One surface needs no name.
    expect(dark).not.toHaveTextContent(/^Gray 100\s*background/);
  });

  it("repeats the content on each surface, at the level of that surface", () => {
    render(ThemeGrid, {
      props: {
        themes: ["g100"],
        surfaces: ["background", "layer-01", "field-02"],
      },
    });

    const level = (name: string) =>
      screen.getByLabelText(name).closest("[class*=bx--layer-]")?.classList[0];
    expect(level("g100 background")).toBe("bx--layer-one");
    expect(level("g100 layer-01")).toBe("bx--layer-two");
    expect(level("g100 field-02")).toBe("bx--layer-two");
    expect(screen.getByText("layer-01")).toBeInTheDocument();
  });
});
