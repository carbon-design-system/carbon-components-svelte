import { fireEvent, render, screen, within } from "@testing-library/svelte";
import ComboBox from "carbon-components-svelte/ComboBox/ComboBox.svelte";
import { matchWords } from "carbon-components-svelte/utils/match-words";
import type { ComponentProps } from "svelte";
import { user } from "../utils/user";

const items = [
  { id: "0", text: "Dallas" },
  { id: "1", text: "Old Frankfurt" },
  { id: "2", text: "Frankfurt", disabled: true },
  { id: "3", text: "Frankfurt 2" },
  { id: "4", text: "São Paulo" },
];

function setup(props: Partial<ComponentProps<ComboBox>> = {}) {
  const view = render(ComboBox, {
    props: { labelText: "Region", items, search: matchWords, ...props },
  });
  return { ...view, input: screen.getByRole("combobox") };
}

const optionTexts = () =>
  screen
    .queryAllByRole("option")
    .map((option) => option.textContent?.replace(/\s+/g, " ").trim());

const highlighted = () =>
  document.getElementById(
    screen.getByRole("combobox").getAttribute("aria-activedescendant") ?? "",
  )?.textContent;

describe("ComboBox search", () => {
  it("lists the best first, and has the first enabled one ready for Enter", async () => {
    const { input } = setup();
    await user.type(input, "frank");

    expect(optionTexts()).toEqual([
      "Frankfurt",
      "Frankfurt 2",
      "Old Frankfurt",
    ]);
    expect(highlighted()).toContain("Frankfurt 2");

    await user.keyboard("{Enter}");
    expect(input).toHaveValue("Frankfurt 2");
  });

  it("shows what it found in semibold", async () => {
    const { input } = setup();
    await user.type(input, "sao");

    const option = screen.getByRole("option", { name: "São Paulo" });
    expect(option.querySelector("strong")).toHaveTextContent(/^São$/);
  });

  it("says that the name was not found above similar ones", async () => {
    const { input } = setup();
    await user.type(input, "dalsla");

    const group = screen.getByRole("group", {
      name: 'No match for "dalsla". Similar:',
    });
    expect(within(group).getByRole("option")).toHaveTextContent("Dallas");
    await user.keyboard("{Enter}");
    expect(input).toHaveValue("Dallas");
  });

  it("announces that the name was not found", async () => {
    vi.useFakeTimers();
    try {
      const { input } = setup();
      // user-event stalls under fake timers.
      input.focus();
      await fireEvent.input(input, { target: { value: "dalsla" } });
      await vi.advanceTimersByTimeAsync(800);
      expect(screen.getByRole("status")).toHaveTextContent(
        'No match for "dalsla". Similar: 1 result available',
      );
    } finally {
      vi.useRealTimers();
    }
  });

  it("creates a new value rather than take a similar one", async () => {
    const { input } = setup({ allowCustomValue: true });
    await user.type(input, "dalsla{Enter}");
    expect(input).toHaveValue("dalsla");
  });

  it("lists every item when it opens with a selected one", async () => {
    const { input } = setup({ selectedId: "3" });
    await user.click(input);
    expect(optionTexts()).toHaveLength(items.length);

    // The same text, but typed.
    await user.clear(input);
    await user.type(input, "Frankfurt 2");
    expect(optionTexts()).toEqual(["Frankfurt 2"]);
  });

  it("keeps the items of a group together", async () => {
    const { input } = setup({
      items: [
        { id: "0", text: "old-db", group: "Americas" },
        { id: "1", text: "web", group: "Americas" },
        { id: "2", text: "db-1", group: "Europe" },
        { id: "3", text: "db-2", group: "Americas" },
      ],
    });
    await user.type(input, "db");
    expect(
      screen
        .getAllByRole("group")
        .map((group) => [
          group.getAttribute("aria-labelledby") &&
            document.getElementById(
              group.getAttribute("aria-labelledby") as string,
            )?.textContent,
          within(group).getAllByRole("option").length,
        ]),
    ).toEqual([
      ["Europe", 1],
      ["Americas", 2],
    ]);
  });
});

describe("ComboBox recentIds", () => {
  it("shows the recent items on top until something is typed", async () => {
    const { input } = setup({ recentIds: ["4", "gone", "0"] });
    await user.click(input);

    const recent = screen.getByRole("group", { name: "Recent" });
    expect(
      within(recent)
        .getAllByRole("option")
        .map((option) => option.textContent?.trim()),
    ).toEqual(["São Paulo", "Dallas"]);
    expect(
      within(screen.getByRole("group", { name: "All" })).getAllByRole("option"),
    ).toHaveLength(3);

    await user.keyboard("{ArrowDown}{ArrowDown}{ArrowDown}");
    expect(highlighted()).toContain("Old Frankfurt");

    await user.type(input, "frank");
    expect(screen.queryByRole("group", { name: "Recent" })).toBeNull();
  });

  it("works without search, and keeps the groups of the items", async () => {
    const { input } = setup({
      search: undefined,
      items: [
        { id: "0", text: "Dallas", group: "Americas" },
        { id: "1", text: "Frankfurt", group: "Europe" },
        { id: "2", text: "Remote" },
      ],
      recentIds: ["1"],
      recentText: "Zuletzt",
      allText: "Alle",
    });
    await user.click(input);
    expect(optionTexts()).toEqual(["Frankfurt", "Remote", "Dallas"]);
    for (const name of ["Zuletzt", "Alle", "Americas"]) {
      expect(screen.getByRole("group", { name })).toBeInTheDocument();
    }
  });
});
