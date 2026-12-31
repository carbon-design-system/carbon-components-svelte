import { render, screen } from "@testing-library/svelte";
import { tick } from "svelte";
import { user } from "../utils/user";
import SelectableTagGroupTest from "./SelectableTagGroup.test.svelte";

const tag = (name: string) => screen.getByRole("button", { name });
const selected = () => screen.getByTestId("selected").textContent;
const submitted = () =>
  new FormData(screen.getByTestId<HTMLFormElement>("form")).getAll("status");
const tabStops = () =>
  screen
    .getAllByRole("button")
    .filter((button) => button.tabIndex === 0)
    .map((button) => button.textContent?.trim());

describe("SelectableTagGroup", () => {
  it("selects several tags, and says so once for each press", async () => {
    const onChange = vi.fn();
    const onTagChange = vi.fn();
    render(SelectableTagGroupTest, {
      selected: ["open"],
      onChange,
      onTagChange,
    });
    expect(screen.getByRole("toolbar", { name: "Status" })).toBeInTheDocument();
    expect(tag("open")).toHaveAttribute("aria-pressed", "true");
    expect(onChange).not.toHaveBeenCalled();

    await user.click(tag("closed"));
    expect(selected()).toBe("open closed");
    await user.click(tag("open"));
    expect(selected()).toBe("closed");
    expect(submitted()).toEqual(["closed"]);
    expect(onChange.mock.calls).toEqual([[["open", "closed"]], [["closed"]]]);
    expect(onTagChange.mock.calls).toEqual([
      [{ selected: true }],
      [{ selected: false }],
    ]);
  });

  it("has at most one selected tag in `single` mode", async () => {
    const { rerender } = render(SelectableTagGroupTest, {
      selected: ["open", "closed"],
      group: { selectionMode: "single" },
    });
    expect(tag("closed")).toHaveAttribute("aria-pressed", "false");
    await user.click(tag("waiting"));
    expect(selected()).toBe("waiting");
    await user.click(tag("waiting"));
    expect(selected()).toBe("");

    await rerender({ selected: ["closed"] });
    expect(tag("closed")).toHaveAttribute("aria-pressed", "true");
  });

  it("keeps the last selected tag with `required`", async () => {
    const onChange = vi.fn();
    const onTagChange = vi.fn();
    render(SelectableTagGroupTest, {
      selected: ["open"],
      group: { required: true },
      onChange,
      onTagChange,
    });
    await user.click(tag("open"));
    expect(selected()).toBe("open");
    expect(onChange).not.toHaveBeenCalled();
    expect(onTagChange).not.toHaveBeenCalled();
  });

  it("is one tab stop, on the selected tag, and moves with the arrow keys", async () => {
    render(SelectableTagGroupTest, {
      selected: ["waiting"],
      disabledTag: "closed",
    });
    await tick();
    expect(tabStops()).toEqual(["waiting"]);
    await user.tab();
    expect(tag("waiting")).toHaveFocus();
    // Past the disabled tag.
    await user.keyboard("{ArrowRight}");
    expect(tag("open")).toHaveFocus();
    expect(selected()).toBe("waiting");
    await user.keyboard(" ");
    expect(selected()).toBe("waiting open");
    expect(tabStops()).toEqual(["open"]);
  });

  it("moves its tab stop from a tag that goes or is disabled", async () => {
    const { rerender } = render(SelectableTagGroupTest);
    await tick();
    expect(tabStops()).toEqual(["open"]);
    await rerender({ disabledTag: "open" });
    await tick();
    expect(tabStops()).toEqual(["waiting"]);
    await rerender({ tags: ["open", "closed"] });
    await tick();
    expect(tabStops()).toEqual(["closed"]);
  });

  it("disables its tags, and submits nothing then", () => {
    render(SelectableTagGroupTest, {
      selected: ["open"],
      group: { disabled: true },
    });
    for (const button of screen.getAllByRole("button")) {
      expect(button).toBeDisabled();
    }
    expect(submitted()).toEqual([]);
  });

  it("restores its first selection when the form is reset", async () => {
    render(SelectableTagGroupTest, { selected: ["open"] });
    await user.click(tag("closed"));
    screen.getByTestId<HTMLFormElement>("form").reset();
    await vi.waitFor(() => expect(selected()).toBe("open"));
  });
});
