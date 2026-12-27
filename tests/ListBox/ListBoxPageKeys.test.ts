import { screen } from "@testing-library/svelte";
import { tick } from "svelte";
import { createItems } from "../utils/create-items";
import { user } from "../utils/user";
import { caseRows, renderCase } from "./family/cases";

async function press(key: string) {
  await user.keyboard(key);
  await tick();
}

function activeDescendant() {
  return screen.getByRole("combobox").getAttribute("aria-activedescendant");
}

describe.each(caseRows)("%s PageUp/PageDown", (_, c) => {
  it("moves the highlight 10 options and stops at either end", async () => {
    renderCase(c, { items: createItems(25) });
    screen.getByRole("combobox").focus();

    await press("{ArrowDown}");
    await press("{Home}");
    expect(activeDescendant()).toMatch(/-0$/);

    await press("{PageDown}");
    expect(activeDescendant()).toMatch(/-10$/);
    await press("{PageDown}");
    expect(activeDescendant()).toMatch(/-20$/);
    await press("{PageDown}");
    expect(activeDescendant()).toMatch(/-24$/);

    await press("{PageUp}");
    expect(activeDescendant()).toMatch(/-14$/);
    await press("{PageUp}");
    expect(activeDescendant()).toMatch(/-4$/);
    await press("{PageUp}");
    expect(activeDescendant()).toMatch(/-0$/);
  });

  it("leaves a closed menu closed", async () => {
    renderCase(c, { items: createItems(25) });
    const field = screen.getByRole("combobox");
    field.focus();

    await press("{PageDown}");

    expect(field).toHaveAttribute("aria-expanded", "false");
  });

  it("renders the option it moves to in a virtualized menu", async () => {
    renderCase(c, { items: createItems(150) });
    screen.getByRole("combobox").focus();

    await press("{ArrowDown}");
    await press("{Home}");
    // Five PageDown presses.
    await press("{PageDown>5/}");

    const activeId = activeDescendant();
    expect(activeId).toMatch(/-50$/);
    await vi.waitFor(() => {
      expect(document.getElementById(activeId ?? "")).toBeInTheDocument();
    });
  });
});
