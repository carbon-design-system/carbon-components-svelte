import { render, screen } from "@testing-library/svelte";
import { get } from "svelte/store";
import { bottomNavMoreRef } from "../../src/UIShell/nav-store.js";
import { user } from "../utils/user";
import BottomNav from "./BottomNav.test.svelte";

describe("BottomNav", () => {
  it("marks the current page", () => {
    render(BottomNav);
    expect(screen.getByRole("link", { current: "page" })).toHaveAccessibleName(
      "Instances",
    );
  });

  it("caps the badge and reads what it means after the name", () => {
    render(BottomNav);
    expect(screen.getByText("99+")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Access, 120 open requests" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Invoices, 3" }),
    ).toBeInTheDocument();
    // Zero asks for nothing.
    expect(screen.getByRole("link", { name: "Overview" })).toBeInTheDocument();
  });

  it("toggles the side nav with More", async () => {
    render(BottomNav);
    const more = screen.getByRole("button", { name: "More" });
    expect(more).toHaveAttribute("aria-expanded", "false");
    await user.click(more);
    expect(more).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("status")).toHaveTextContent("open");
  });

  it("gives the menu button back to the header when it unmounts", () => {
    const { unmount } = render(BottomNav);
    expect(get(bottomNavMoreRef)).toBe(screen.getByRole("button"));
    unmount();
    expect(get(bottomNavMoreRef)).toBeNull();
  });
});
