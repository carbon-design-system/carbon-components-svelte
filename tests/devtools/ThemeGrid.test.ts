import { render, screen, within } from "@testing-library/svelte";
import { user } from "../utils/user";
import ThemeGrid from "./ThemeGrid.test.svelte";

describe("ThemeGrid", () => {
  it("shows the content once in each theme, in a group named after it", () => {
    render(ThemeGrid, { props: { themes: ["g100", "white"] } });

    const fields = screen.getAllByRole("textbox");
    expect(fields.map((field) => field.getAttribute("data-cell"))).toEqual([
      "grid-g100-background",
      "grid-white-background",
    ]);
    const dark = screen.getByRole("group", { name: "Gray 100" });
    expect(dark).toHaveClass("bx--g100");
    expect(dark).toContainElement(fields[0]);
    expect(
      screen.queryByRole("group", { name: "background" }),
    ).not.toBeInTheDocument();
  });

  it("names a surface that isn't the page, also when it is the only one", () => {
    render(ThemeGrid, { props: { themes: ["white"], surfaces: ["layer-01"] } });

    expect(
      within(screen.getByRole("group", { name: "layer-01" })).getByRole(
        "textbox",
      ),
    ).toBeInTheDocument();
  });

  it("puts the content of a surface one level up", () => {
    render(ThemeGrid, {
      props: {
        themes: ["g100"],
        surfaces: ["background", "layer-01", "layer-02", "layer-03"],
      },
    });

    const dark = screen.getByRole("group", { name: "Gray 100" });
    const level = (name: string) =>
      within(dark).getByRole("group", { name }).classList[0];
    expect(level("background")).toBe("bx--layer-one");
    expect(level("layer-01")).toBe("bx--layer-two");
    expect(level("layer-02")).toBe("bx--layer-three");
    expect(level("layer-03")).toBe("bx--layer-three");
  });

  it("keeps the ids and radio groups of the copies apart", async () => {
    render(ThemeGrid, {
      props: {
        themes: ["white", "g100"],
        surfaces: ["background", "layer-01"],
      },
    });

    const ids = [...document.querySelectorAll("[id]")].map((el) => el.id);
    expect(new Set(ids).size).toBe(ids.length);

    await user.click(screen.getAllByLabelText("Premium")[0]);
    expect(
      screen
        .getAllByLabelText<HTMLInputElement>("Standard")
        .map((radio) => radio.checked),
    ).toEqual([false, true, true, true]);
  });
});
