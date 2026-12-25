import { render, screen } from "@testing-library/svelte";
import FormControls from "./Form.controls.test.svelte";

const SIZE_CLASS = /--(xs|sm|field|lg|xl)$/;

function sizeClasses() {
  const button = (name: string) => screen.getByRole("button", { name });
  return Object.fromEntries(
    Object.entries({
      switcher: screen.getByTestId("switcher"),
      skeleton: screen.getByTestId("skeleton"),
      toggles: screen.getByTestId("toggles"),
      overflow: button("More"),
      menuButton: button("Actions"),
      comboButton: button("Save"),
      toolbarMenu: button("Table settings"),
    }).map(([name, element]) => [
      name,
      [...element.classList].filter((c) => SIZE_CLASS.test(c)).join(" "),
    ]),
  );
}

describe("Form size on button-like controls", () => {
  it.each([
    [
      "xs",
      {
        switcher: "bx--content-switcher--xs",
        skeleton: "bx--content-switcher--xs",
        toggles: "bx--toggle-button-group--xs",
        overflow: "bx--overflow-menu--xs",
        menuButton: "bx--btn--sm bx--menu-button__trigger--xs",
        comboButton: "bx--btn--sm",
      },
    ],
    [
      "sm",
      {
        switcher: "bx--content-switcher--sm",
        skeleton: "bx--content-switcher--sm",
        toggles: "bx--toggle-button-group--sm",
        overflow: "bx--overflow-menu--sm",
        menuButton: "bx--btn--sm",
        comboButton: "bx--btn--sm",
      },
    ],
    [
      "xl",
      {
        switcher: "bx--content-switcher--xl",
        skeleton: "bx--content-switcher--xl",
        toggles: "bx--toggle-button-group--lg",
        overflow: "bx--overflow-menu--xl",
        menuButton: "",
        comboButton: "",
      },
    ],
  ] as const)("matches the fields at %s", (size, expected) => {
    render(FormControls, { props: { size } });

    // A table toolbar sets the height of its own menu.
    expect(sizeClasses()).toEqual({ ...expected, toolbarMenu: "" });
  });

  it("keeps a control's own size", () => {
    render(FormControls, { props: { size: "xs", ownSize: "md" } });

    expect(sizeClasses()).toEqual({
      switcher: "",
      skeleton: "",
      toggles: "",
      overflow: "",
      menuButton: "bx--btn--field",
      comboButton: "bx--btn--field",
      toolbarMenu: "",
    });
  });
});
