import { render, screen } from "@testing-library/svelte";
import SubHeader from "carbon-components-svelte/UIShell/SubHeader.svelte";
import { tick } from "svelte";
import { user } from "../utils/user";
import Fixture from "./SubHeader.test.svelte";

const trigger = () => screen.getByRole("button", { name: "4500231902" });
const search = () => screen.queryByRole("combobox", { name: "Find an order" });

async function openPanel() {
  await user.click(trigger());
  await tick();
}

describe("SubHeader", () => {
  it("has the title as the heading, and a button only with a switcher", () => {
    render(SubHeader, { props: { title: "INTAC010" } });

    expect(
      screen.getByRole("heading", { level: 1, name: "INTAC010" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("keeps the heading while it is a button, and focuses the search", async () => {
    render(Fixture);
    expect(
      screen.getByRole("heading", { level: 1, name: "4500231902" }),
    ).toContainElement(trigger());
    expect(trigger()).toHaveAttribute("aria-expanded", "false");
    expect(search()).not.toBeInTheDocument();

    await openPanel();
    expect(trigger()).toHaveAttribute("aria-expanded", "true");
    expect(search()).toHaveFocus();
  });

  it("closes with one Escape from the search and focuses the title", async () => {
    render(Fixture);
    await openPanel();

    await user.keyboard("{Escape}");
    expect(search()).not.toBeInTheDocument();
    expect(trigger()).toHaveFocus();
  });

  it("closes once an option is picked with the keyboard", async () => {
    const onSelect = vi.fn();
    render(Fixture, { props: { onSelect } });
    await openPanel();

    await user.keyboard("{ArrowDown}{ArrowDown}{Enter}");
    expect(onSelect).toHaveBeenCalledWith("4500229417");
    expect(search()).not.toBeInTheDocument();
    expect(trigger()).toHaveFocus();
  });

  it("stays open on a press that picks nothing", async () => {
    render(Fixture);
    await openPanel();

    await user.click(screen.getByRole("option", { name: "4500231640" }));
    expect(search()).toBeInTheDocument();
  });

  it("closes on a press on a link in the panel, or outside", async () => {
    render(Fixture);
    await openPanel();
    await user.click(screen.getByRole("link", { name: "All open orders" }));
    expect(search()).not.toBeInTheDocument();

    await openPanel();
    await new Promise((resolve) => setTimeout(resolve));
    await user.click(screen.getByRole("button", { name: "After" }));
    expect(search()).not.toBeInTheDocument();
  });

  it("closes when Tab leaves the panel, and leaves focus there", async () => {
    render(Fixture);
    await openPanel();
    screen.getByRole("button", { name: "Done" }).focus();

    await user.tab();
    expect(screen.getByRole("link", { name: "Lines 240" })).toHaveFocus();
    expect(search()).not.toBeInTheDocument();
  });

  it("closes with Escape on the title", async () => {
    render(Fixture);
    await openPanel();
    trigger().focus();

    await user.keyboard("{Escape}");
    expect(search()).not.toBeInTheDocument();
    expect(trigger()).toHaveFocus();
  });

  it("focuses the title when the panel's own button closes it", async () => {
    render(Fixture);
    await openPanel();

    await user.click(screen.getByRole("button", { name: "Done" }));
    await tick();
    expect(search()).not.toBeInTheDocument();
    expect(trigger()).toHaveFocus();
  });

  it("focuses the title again once it has loaded", async () => {
    const { rerender } = render(Fixture);
    await openPanel();

    await rerender({ loading: true });
    expect(search()).not.toBeInTheDocument();
    await rerender({ loading: false });
    await tick();
    expect(search()).not.toBeInTheDocument();
    expect(trigger()).toHaveFocus();
  });

  it("still sticks after a change with a style of its own", async () => {
    const { rerender } = render(Fixture, { props: { style: "color: red" } });
    const row = screen.getByTestId("row");
    await vi.waitFor(() => expect(row.style.top).toBe("0px"));

    await rerender({ title: "4500229417" });
    expect(row.style.top).toBe("0px");
    await rerender({ style: "color: blue" });
    await tick();
    expect(row.style.top).toBe("0px");
  });

  it("moves between the pages that show, and past a hidden More", async () => {
    render(Fixture);
    const lines = screen.getByRole("link", { name: "Lines 240" });
    lines.focus();

    await user.keyboard("{End}");
    expect(screen.getByRole("link", { name: "Approval" })).toHaveFocus();
    await user.keyboard("{ArrowRight}");
    expect(lines).toHaveFocus();
  });

  it("renders the pages as links, not as a menu bar", () => {
    render(Fixture);

    expect(screen.queryByRole("menubar")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Lines 240" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("shows a skeleton in place of the title and the detail", () => {
    render(SubHeader, {
      props: { title: "4500231902", detail: "Norvik", loading: true },
    });

    expect(screen.queryByRole("heading")).not.toBeInTheDocument();
    expect(screen.queryByText("Norvik")).not.toBeInTheDocument();
  });
});
