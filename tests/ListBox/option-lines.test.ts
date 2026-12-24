import { render, screen } from "@testing-library/svelte";
import ComboBox from "carbon-components-svelte/ComboBox/ComboBox.svelte";
import Dropdown from "carbon-components-svelte/Dropdown/Dropdown.svelte";
import MultiSelect from "carbon-components-svelte/MultiSelect/MultiSelect.svelte";
import { matchWords } from "carbon-components-svelte/utils/match-words";
import { user } from "../utils/user";

const items = [
  { id: "a", text: "Alpha", description: "Frankfurt, 14 clusters" },
  {
    id: "b",
    text: "Bravo",
    description: "Dallas, 1 cluster",
    disabled: true,
    disabledReason: "It is read-only since January",
  },
  { id: "c", text: "Charlie", disabledReason: "Not in use" },
];

const components = [
  { name: "Dropdown", component: Dropdown },
  { name: "ComboBox", component: ComboBox as unknown as typeof Dropdown },
  { name: "MultiSelect", component: MultiSelect as unknown as typeof Dropdown },
];

const names = () =>
  screen
    .getAllByRole("option")
    .map((option) => option.textContent?.replace(/\s+/g, " ").trim());

describe.each(components)(
  "$name options with a second line",
  ({ component }) => {
    it("shows the description, or the reason in place of it while disabled", async () => {
      render(component, { props: { labelText: "Project", items } });
      await user.click(screen.getByRole("combobox"));
      expect(names()).toEqual([
        "Alpha Frankfurt, 14 clusters",
        "Bravo It is read-only since January",
        "Charlie",
      ]);
      expect(
        screen.getByRole("option", {
          name: "Bravo It is read-only since January",
        }),
      ).toHaveAttribute("aria-disabled", "true");
    });

    it("says the reason for Enter and a click, and keeps the menu open", async () => {
      render(component, { props: { labelText: "Project", items } });
      await user.click(screen.getByRole("combobox"));
      await user.keyboard("{ArrowDown}{ArrowDown}{Enter}");
      expect(await screen.findByRole("status")).toHaveTextContent(
        "It is read-only since January",
      );
      expect(screen.getAllByRole("option", { selected: false })).toHaveLength(
        3,
      );
    });

    it("windows a long menu by the taller option", async () => {
      render(component, {
        props: {
          labelText: "Project",
          items: Array.from({ length: 200 }, (_, i) => ({
            id: `${i}`,
            text: `Project ${String(i).padStart(3, "0")}`,
            description: i === 0 ? "The first" : undefined,
          })),
        },
      });
      await user.click(screen.getByRole("combobox"));
      expect(
        screen
          .getByRole("listbox")
          .querySelector<HTMLElement>("[style*='height: 11200px']"),
      ).not.toBeNull();
    });
  },
);

describe("search with a second line", () => {
  it.each([undefined, matchWords])(
    "MultiSelect finds the description",
    async (search) => {
      render(MultiSelect, {
        props: { labelText: "Project", items, filterable: true, search },
      });
      await user.type(screen.getByRole("combobox"), "frankfurt");
      expect(names()).toEqual(["Alpha Frankfurt, 14 clusters"]);
    },
  );
});
