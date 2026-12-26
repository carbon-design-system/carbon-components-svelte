import { render, screen } from "@testing-library/svelte";
import ButtonSecondaryLabel from "./Button.secondaryLabel.test.svelte";

describe("Button secondaryLabel", () => {
  it("names the button with both lines, label first", () => {
    render(ButtonSecondaryLabel);

    expect(screen.getByTestId("text")).toHaveAccessibleName(
      "Open box €158, 6 min to clean",
    );
    expect(screen.getByRole("link")).toHaveAccessibleName("Book trip Dec 28");
  });

  it.each([
    [undefined, "bx--btn--lg"],
    ["small", "bx--btn--lg"],
    ["lg", "bx--btn--lg"],
    ["xl", "bx--btn--xl"],
    ["2xl", "bx--btn--xl"],
  ] as const)("with size %s has the class %s", (size, expected) => {
    render(ButtonSecondaryLabel, { size });

    const button = screen.getByTestId("text");
    expect(
      [...button.classList].filter((name) =>
        /^bx--btn--(xs|sm|field|lg|xl)$/.test(name),
      ),
    ).toEqual([expected]);
  });

  it("is ignored in an icon-only button", () => {
    render(ButtonSecondaryLabel);

    const button = screen.getByTestId("icon-only");
    expect(button).toHaveAccessibleName("Add item");
    expect(button).not.toHaveTextContent("€158");
    expect(button).not.toHaveClass("bx--btn--lg");
  });
});
