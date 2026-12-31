import { act, render, screen, within } from "@testing-library/svelte";
import { tick } from "svelte";
import { get } from "svelte/store";
import { createForm } from "../../src/Form/create-form.js";
import { user } from "../utils/user";
import SaveBar from "./SaveBar.test.svelte";

const setup = (
  props: Record<string, unknown> = {},
  options: Record<string, unknown> = {},
) => {
  const submit = vi.fn();
  const form = createForm({
    id: "settings",
    initialValues: { name: "Billing", city: "Berlin" } as {
      name: string;
      city: string;
      other?: unknown;
    },
    submit,
    ...options,
  });
  render(SaveBar, { props: { form, ...props } });
  return { form, submit };
};

const field = (name: string) => screen.getByRole("textbox", { name });
const button = (name: string) => screen.getByRole("button", { name });
const bar = () => document.querySelector(".bx--save-bar") as HTMLElement;
const change = async () => {
  await user.type(field("Name"), " Europe");
  await user.type(field("City"), " Mitte");
};

describe("SaveBar", () => {
  it("is inert until something changes", async () => {
    setup();
    expect(bar()).toHaveAttribute("inert");
    await user.type(field("Name"), "!");
    expect(bar()).not.toHaveAttribute("inert");
    expect(button("1 change not saved")).toBeInTheDocument();
    await user.type(field("Name"), "{Backspace}");
    expect(bar()).toHaveAttribute("inert");
  });

  for (const outside of [false, true]) {
    const where = outside ? "outside" : "inside";

    it(`saves from ${where} the form, and focus goes back`, async () => {
      const onSubmit = vi.fn();
      const { form, submit } = setup({ outside, onSubmit });
      await change();
      await user.click(button("Save"));
      await vi.waitFor(() => expect(field("City")).toHaveFocus());
      expect(submit).toHaveBeenCalledTimes(1);
      expect(onSubmit).toHaveBeenCalledTimes(outside ? 0 : 1);
      expect(get(form.changes)).toEqual([]);
      expect(bar()).toHaveTextContent("Saved");
    });

    it(`discards from ${where} the form, and focus goes back`, async () => {
      setup({ outside });
      await change();
      await user.click(button("Discard"));
      expect(field("Name")).toHaveValue("Billing");
      expect(field("City")).toHaveValue("Berlin");
      await vi.waitFor(() => expect(field("City")).toHaveFocus());
    });

    it(`keeps the changes ${where} when discard is canceled`, async () => {
      setup({
        outside,
        onDiscard: (event: CustomEvent) => event.preventDefault(),
      });
      await change();
      await user.click(button("Discard"));
      expect(field("City")).toHaveValue("Berlin Mitte");
      expect(button("Discard")).toHaveFocus();
    });
  }

  it("leaves focus in the field when Enter saves", async () => {
    const { submit } = setup({ bar: { returnFocusTo: () => field("City") } });
    await user.type(field("Name"), "!{Enter}");
    await vi.waitFor(() => expect(bar()).toHaveTextContent("Saved"));
    await tick();
    expect(submit).toHaveBeenCalledTimes(1);
    expect(field("Name")).toHaveFocus();
  });

  it("takes focus to `returnFocusTo`", async () => {
    setup({ bar: { returnFocusTo: () => field("Name") } });
    await change();
    await user.click(button("Discard"));
    await vi.waitFor(() => expect(field("Name")).toHaveFocus());
  });

  it("takes focus to the heading after a touch, which opens no keyboard", async () => {
    setup();
    await change();
    await user.pointer({ keys: "[TouchA]", target: button("Discard") });
    await vi.waitFor(() => expect(screen.getByRole("heading")).toHaveFocus());
  });

  it("goes from one Undo to the next, then back to the field", async () => {
    setup({ bar: { labels: { name: "Name" } } });
    await change();
    await user.click(button("2 changes not saved"));
    const list = screen.getByRole("list", { name: "Changes" });
    expect(within(list).getAllByRole("listitem")).toHaveLength(2);

    await user.click(button("Undo Name"));
    expect(field("Name")).toHaveValue("Billing");
    // No label for it, so its name stands in.
    await vi.waitFor(() => expect(button("Undo city")).toHaveFocus());

    await user.click(button("Undo city"));
    await vi.waitFor(() => expect(field("City")).toHaveFocus());
    expect(list).not.toBeInTheDocument();
  });

  it("closes the list with Escape, which goes no further", async () => {
    const onKeydown = vi.fn();
    setup();
    document.addEventListener("keydown", onKeydown);
    await change();
    onKeydown.mockClear();
    await user.click(button("2 changes not saved"));
    await user.tab({ shift: true });
    expect(button("Undo city")).toHaveFocus();
    onKeydown.mockClear();
    await user.keyboard("{Escape}");
    document.removeEventListener("keydown", onKeydown);
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
    expect(button("2 changes not saved")).toHaveFocus();
    expect(onKeydown).not.toHaveBeenCalled();
  });

  it("shows the list from the first change with `open`, and closes it after the last", async () => {
    const { form } = setup({ bar: { open: true } });
    form.setValue("name", "Billing Europe");
    await tick();
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
    form.undo("name");
    await tick();
    form.setValue("name", "Billing Asia");
    await tick();
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });

  it("says why saving failed until the next change", async () => {
    const submit = vi.fn().mockRejectedValue(new Error("Offline."));
    setup(
      { bar: { failedText: (error: Error) => `Not saved. ${error.message}` } },
      { submit },
    );
    await change();
    await user.click(button("Save"));
    await vi.waitFor(() =>
      expect(bar()).toHaveTextContent("Not saved. Offline."),
    );
    await user.click(button("Try again"));
    expect(submit).toHaveBeenCalledTimes(2);

    await user.type(field("Name"), "!");
    expect(bar()).not.toHaveTextContent("Not saved. Offline.");
    expect(button("Save")).toBeInTheDocument();
  });

  it("can't discard or undo while it saves", async () => {
    setup({ bar: { open: true } }, { submit: () => new Promise(() => {}) });
    await change();
    await user.click(button("Save"));
    expect(button("Discard")).toBeDisabled();
    expect(button("Undo city")).toBeDisabled();
  });

  it("says the count once it settles, not on the first render", async () => {
    vi.useFakeTimers();
    try {
      const spoken = () =>
        document.querySelector("[data-announcer] [role=status]")?.textContent ??
        "";
      const { form } = setup();
      const type = async (name: string, value: string, wait: number) => {
        form.setValue(name, value);
        await act(() => vi.advanceTimersByTimeAsync(wait));
      };
      await type("name", "Billing", 1000);
      expect(spoken()).toBe("");
      await type("name", "Billing E", 100);
      await type("city", "Bonn", 100);
      expect(spoken()).toBe("");
      await type("city", "Bonn", 1000);
      expect(spoken()).toBe("2 changes not saved");
    } finally {
      vi.useRealTimers();
    }
  });

  describe("Saved", () => {
    beforeEach(() => {
      vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    });
    afterEach(() => {
      vi.useRealTimers();
    });

    const save = async () => {
      const { form } = setup();
      form.setValue("name", "Billing Europe");
      await tick();
      await form.submit();
      await tick();
      expect(bar()).toHaveTextContent("Saved");
      return form;
    };

    it("goes after 6 seconds", async () => {
      await save();
      vi.advanceTimersByTime(5900);
      await tick();
      expect(bar()).toHaveTextContent("Saved");
      vi.advanceTimersByTime(200);
      await tick();
      expect(bar()).not.toHaveTextContent("Saved");
      expect(bar()).toHaveAttribute("inert");
    });

    it("goes with the next change, and doesn't come back", async () => {
      const form = await save();
      form.setValue("name", "Billing Asia");
      await tick();
      expect(bar()).toHaveTextContent("1 change not saved");
      form.undo("name");
      await tick();
      expect(bar()).not.toHaveTextContent("Saved");
    });

    it("stays while the pointer is on it", async () => {
      await save();
      const mouse = { pointerType: "mouse" };
      bar().dispatchEvent(new PointerEvent("pointerenter", mouse));
      vi.advanceTimersByTime(20_000);
      await tick();
      expect(bar()).toHaveTextContent("Saved");
      bar().dispatchEvent(new PointerEvent("pointerleave", mouse));
      vi.advanceTimersByTime(6100);
      await tick();
      expect(bar()).not.toHaveTextContent("Saved");
    });
  });

  it.each([
    ["a switch", true, false, "On", "Off"],
    ["a number", 1200, 90, "1,200", "90"],
    ["an empty text", "", "Berlin", "empty", "Berlin"],
    ["a list", ["a"], ["a", "b", 3], "a", "a, b, and 3"],
    ["an empty list", ["a"], [], "a", "empty"],
  ])("writes %s", async (_, saved, value, from, to) => {
    const { form } = setup(
      { bar: { locale: "en" } },
      { initialValues: { name: "", city: "", other: saved } },
    );
    form.setValue("other", value);
    await tick();
    await user.click(button("1 change not saved"));
    const change = screen.getByRole("listitem");
    expect(change.querySelector(".bx--value-change__from")).toHaveTextContent(
      from,
    );
    expect(change.querySelector(".bx--value-change__to")).toHaveTextContent(to);
  });

  it.each([
    ["a list of objects", [{ a: 1 }], [{ a: 2 }], undefined],
    ["what `formatValue` leaves out", "old", "new", () => null],
  ])("shows only the name of %s", async (_, saved, value, formatValue) => {
    const { form } = setup(
      { bar: { formatValue, labels: { other: "Other" } } },
      { initialValues: { name: "", city: "", other: saved } },
    );
    form.setValue("other", value);
    await tick();
    await user.click(button("1 change not saved"));
    expect(screen.getByRole("listitem").textContent?.trim()).toMatch(
      /^Other\s*Undo$/,
    );
  });
});
