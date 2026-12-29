import { fireEvent, render, screen } from "@testing-library/svelte";
import { tick } from "svelte";
import { user } from "../utils/user";
import TokenSearch from "./TokenSearch.test.svelte";

const held = { key: "status", op: "eq", values: ["h"] };
const field = () => screen.getByRole<HTMLInputElement>("combobox");
const options = () =>
  screen
    .queryAllByRole("option")
    .map((option) => option.textContent?.replace(/\s+/g, " ").trim());
const state = () =>
  JSON.parse(document.querySelector("output")?.textContent ?? "");
const line = () => document.querySelector(".bx--token-search__line");

function setup(props = {}) {
  const handlers = { onchange: vi.fn(), onsearch: vi.fn(), onclear: vi.fn() };
  render(TokenSearch, { props: { ...handlers, ...props } });
  return handlers;
}

describe("TokenSearch", () => {
  it("suggests names in an empty field, then the values with counts", async () => {
    const { onchange } = setup();
    await user.click(field());
    expect(options()).toEqual(["Status status:", "Amount amount:", "Due due:"]);

    await user.keyboard("sta{Tab}");
    expect(field()).toHaveValue("status:");
    expect(field()).toHaveFocus();
    expect(options()).toEqual([
      "Settled settled 1,200",
      "Held held 4",
      "In progress in-progress 0",
    ]);

    await user.keyboard("{ArrowDown}{ArrowDown}");
    expect(field()).toHaveAttribute(
      "aria-activedescendant",
      screen.getByRole("option", { selected: true }).id,
    );
    await user.keyboard("{Enter}");
    expect(field()).toHaveValue("status:held ");
    await tick();
    expect(onchange).toHaveBeenLastCalledWith({
      value: "status:held ",
      filters: [held],
      query: "",
    });
  });

  it("leaves the field on Tab while nothing is typed", async () => {
    setup();
    await user.click(field());
    await user.tab();
    expect(field()).not.toHaveFocus();
    expect(field()).toHaveValue("");
    expect(options()).toEqual([]);
  });

  it("searches on Enter and closes the menu over the results", async () => {
    const { onsearch } = setup();
    await user.type(field(), "status:he");
    expect(options()).toHaveLength(1);
    await user.keyboard("{Enter}");
    expect(options()).toEqual([]);
    expect(onsearch).toHaveBeenCalledExactlyOnceWith("status:he");
  });

  it("closes the menu on Escape, and only the next one empties the field", async () => {
    const { onclear } = setup();
    await user.type(field(), "sta");
    await user.keyboard("{Escape}");
    expect(options()).toEqual([]);
    expect(field()).toHaveValue("sta");
    expect(onclear).not.toHaveBeenCalled();
    await user.keyboard("{Escape}");
    expect(field()).toHaveValue("");
    expect(onclear).toHaveBeenCalledTimes(1);
  });

  it("follows filters set from outside, and keeps the words and the filters it can't show", async () => {
    setup({ value: "amount:10.. printer" });
    await user.click(screen.getByRole("button", { name: "Held only" }));
    expect(field()).toHaveValue("status:held printer");
    await user.type(field(), "s");
    expect(state()).toEqual({
      value: "status:held printers",
      filters: [held, { key: "other", op: "eq", values: [1] }],
      query: "printers",
    });
    await user.click(screen.getByRole("button", { name: "Clear all" }));
    expect(field()).toHaveValue("printers");
  });

  it("writes the filters it starts with", () => {
    setup({ filters: [held], query: "" });
    expect(field()).toHaveValue("status:held");
  });

  it("holds back a mistake until the caret leaves it, then corrects it", async () => {
    setup();
    await user.type(field(), "status:hedl");
    expect(field()).not.toHaveAttribute("aria-invalid");
    expect(state().filters).toEqual([]);

    await user.type(field(), " x");
    expect(field()).toHaveAttribute("aria-invalid", "true");
    expect(field()).toHaveAccessibleDescription(
      /Status has no “hedl”\. Did you mean Held\?/,
    );
    await user.click(
      screen.getByRole("button", { name: "Did you mean Held?" }),
    );
    expect(field()).toHaveValue("status:held x");
    expect(field()).toHaveFocus();
    expect(field()).not.toHaveAttribute("aria-invalid");
  });

  it("says how to write a range while the caret is in one", async () => {
    setup();
    await user.type(field(), "amount:abc");
    expect(line()).toHaveTextContent("Write Amount as 10..50, 10.. or ..50.");
    expect(line()?.querySelector(".bx--token-search__problem")).toBeNull();
  });

  it("says how the text was read", () => {
    setup({
      value: "status:held,settled amount:10..50 printer",
      resultCount: 1,
    });
    expect(line()).toHaveTextContent(
      "Status: Settled, Held; Amount: 10 to 50; “printer”: 1 result",
    );
  });

  it("ignores the keys of an input method", async () => {
    const { onsearch } = setup();
    await user.type(field(), "sta");
    await user.keyboard("{ArrowDown}");
    await fireEvent.keyDown(field(), { key: "Enter", isComposing: true });
    expect(field()).toHaveValue("sta");
    expect(onsearch).not.toHaveBeenCalled();
  });

  it("greys the line under a disabled field", () => {
    setup({ value: "status:held", resultCount: 1, props: { disabled: true } });
    expect(line()).toHaveClass("bx--token-search__line--disabled");
  });

  it.each(["disabled", "readonly"])(
    "suggests nothing when %s",
    async (name) => {
      setup({ value: "status:hedl x", props: { [name]: true } });
      await user.click(field());
      await user.keyboard("{ArrowDown}");
      expect(options()).toEqual([]);
      expect(screen.queryByRole("button", { name: /Did you mean/ })).toBeNull();
    },
  );
});

describe("TokenSearch in a flush ActionBar", () => {
  const barField = () =>
    screen.getByRole<HTMLInputElement>("combobox", { name: "In a bar" });
  const menu = () => document.querySelector(".bx--token-search__menu");

  async function type(text: string) {
    render(TokenSearch, { props: { flush: true } });
    await user.click(barField());
    await user.keyboard(text);
  }

  it("offers a correction in the menu once the caret leaves the mistake", async () => {
    await type("status:hedl");
    expect(screen.queryByRole("group")).toBeNull();

    await user.keyboard(" ");
    const group = screen.getByRole("group", { name: "Status has no “hedl”." });
    expect(group).toContainElement(
      screen.getByRole("option", { name: "Did you mean Held?" }),
    );

    await user.keyboard("{Tab}");
    expect(barField()).toHaveFocus();
    expect(barField().value.trim()).toBe("status:held");
    expect(screen.queryByRole("group")).toBeNull();
  });

  it("lists the suggestions first, and Tab takes only those", async () => {
    await type("status:hedl amo");
    expect(options()).toEqual([
      expect.stringMatching(/^Amount amount:/),
      "Did you mean Held?",
    ]);
    await user.keyboard("{Tab}");
    expect(barField()).toHaveValue("status:hedl amount:");

    await user.keyboard("{ArrowDown}{Enter}");
    expect(barField().value).toMatch(/^status:held amount:/);
  });

  it("stays closed after Escape until focus comes back", async () => {
    await type("status:hedl {Escape}");
    expect(menu()).toBeNull();
    expect(barField()).toHaveValue("status:hedl ");

    await user.tab();
    expect(barField()).not.toHaveFocus();
    await user.click(barField());
    expect(menu()).not.toBeNull();
  });

  it("leaves an old mistake alone when Tab only passes through", async () => {
    await type("status:hedl ");
    await user.click(document.body);
    barField().focus();
    expect(await screen.findByRole("option")).toBeVisible();

    await user.keyboard("{Tab}");
    expect(barField()).not.toHaveFocus();
    expect(barField()).toHaveValue("status:hedl ");

    barField().focus();
    await user.keyboard("{ArrowDown}{Tab}");
    expect(barField().value.trim()).toBe("status:held");
  });

  it("is no list without an option", async () => {
    await type("status:zzzzzz ");
    expect(menu()).toHaveTextContent("Status has no “zzzzzz”.");
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(barField()).toHaveAttribute("aria-expanded", "false");
  });

  it("says how to write the value being typed", async () => {
    await type("amount:abc");
    expect(menu()).toHaveTextContent("Write Amount as 10..50, 10.. or ..50.");
  });
});
