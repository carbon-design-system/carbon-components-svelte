import { render, screen } from "@testing-library/svelte";
import { tick } from "svelte";
import { user } from "../utils/user";
import ListDetail from "./ListDetail.test.svelte";

const ids = [0, 1, 2];
const button = (name: string) => screen.getByRole("button", { name });
const detail = () => screen.queryByRole("region", { name: "Details" });

describe("ListDetail", () => {
  it("compares ids as text, and 0 is an id", async () => {
    const { component } = render(ListDetail, { ids, selectedId: "0" });
    expect(screen.getByText("1 of 3")).toBeInTheDocument();
    expect(button("Request 0")).toHaveAttribute("aria-current", "true");

    await user.click(button("Next"));
    expect(component.selectedId).toBe(1);
    component.selectedId = null;
    await tick();
    expect(detail()).not.toBeInTheDocument();
  });

  it("stays where it is when an event is canceled", async () => {
    const seen: unknown[] = [];
    const { component } = render(ListDetail, {
      ids,
      selectedId: 1,
      onEvent: (event: CustomEvent) => {
        seen.push([event.type, event.detail]);
        event.preventDefault();
      },
    });
    button("Request 1").focus();
    await user.keyboard("{Escape}");
    await user.click(button("Previous"));
    await user.click(button("Request 2"));
    await user.click(button("Close"));
    expect(component.selectedId).toBe(1);
    expect(seen).toEqual([
      ["close", { id: 1, trigger: "escape-key" }],
      ["open", { id: 0, trigger: "previous" }],
      ["open", { id: 2, trigger: "item" }],
      ["close", { id: 1, trigger: "close-button" }],
    ]);
  });

  it("says the name of the next item once it is known", async () => {
    const { component } = render(ListDetail, {
      ids,
      selectedId: 0,
      detailText: "First",
    });
    await user.click(button("Next"));
    const said = () =>
      [...document.querySelectorAll('[role="status"]')]
        .map((node) => node.textContent)
        .join();
    expect(said()).not.toContain("First");
    component.detailText = "Second";
    await vi.waitFor(() => expect(said()).toContain("Second"));
  });

  it("keeps the focus on the details when their heading comes late", async () => {
    const { component } = render(ListDetail);
    await user.click(button("Request 1"));
    expect(detail()).toHaveFocus();
    component.heading = "Slow network";
    await tick();
    expect(detail()).toHaveFocus();
  });

  it("returns the focus to what opened an item in a list of its own", async () => {
    render(ListDetail, { ids, ownList: true });
    await user.click(button("Row 2"));
    expect(screen.getByText("3 of 3")).toBeInTheDocument();
    await user.click(button("Close"));
    expect(button("Row 2")).toHaveFocus();
  });

  it("has no way to step without `ids`", () => {
    render(ListDetail, { selectedId: 1 });
    expect(screen.queryByRole("button", { name: "Next" })).toBeNull();
    expect(button("Close")).toBeInTheDocument();
  });
});
