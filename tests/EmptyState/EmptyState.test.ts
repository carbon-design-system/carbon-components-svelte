import { render, screen } from "@testing-library/svelte";
import EmptyStateComponent from "../../src/EmptyState/EmptyState.svelte";
import { user } from "../utils/user";
import EmptyState from "./EmptyState.test.svelte";
import EmptyStateTitleChildren from "./EmptyState.titleChildren.test.svelte";
import EmptyStateInSection from "./EmptyStateInSection.test.svelte";
import EmptyStateSuggestions from "./EmptyStateSuggestions.test.svelte";

describe("EmptyState", () => {
  it("renders the title as an h3 with the subtitle and actions", () => {
    render(EmptyState);

    expect(
      screen.getByRole("heading", { level: 3, name: "No projects yet" }),
    ).toBeVisible();
    expect(
      screen.getByText(
        "Projects hold the files and people for one piece of work.",
      ),
    ).toHaveClass("bx--empty-state__subtitle");
    expect(
      screen.getByRole("button", { name: "Create project" }).parentElement,
    ).toHaveClass("bx--empty-state__actions");
  });

  it("sets the heading level", () => {
    render(EmptyState, { headingLevel: 2 });

    expect(
      screen.getByRole("heading", { level: 2, name: "No projects yet" }),
    ).toBeVisible();
  });

  it("titles itself one level below the Section it sits in", () => {
    render(EmptyStateInSection);

    expect(
      screen.getByRole("heading", { level: 4, name: "Files" }),
    ).toBeVisible();
    expect(
      screen.getByRole("heading", { level: 5, name: "No files yet" }),
    ).toBeVisible();
  });

  it("renders no heading without a title", () => {
    render(EmptyStateComponent, { subtitleText: "Nothing here" });

    expect(screen.queryByRole("heading")).toBeNull();
  });

  it("renders the heading for a `titleChildren` slot without a title", () => {
    render(EmptyStateTitleChildren);

    expect(
      screen.getByRole("heading", { level: 3, name: "Custom title" }),
    ).toBeVisible();
  });

  it("renders the `subtitleText` prop when there is no subtitle slot", () => {
    render(EmptyStateComponent, { subtitleText: "Nothing here" });

    expect(screen.getByText("Nothing here")).toHaveClass(
      "bx--empty-state__subtitle",
    );
  });

  it("caps the heading level at 6 inside a level 6 Section", () => {
    render(EmptyStateInSection, { level: 6 });

    expect(
      screen.getByRole("heading", { level: 6, name: "No files yet" }),
    ).toBeVisible();
  });

  it("hides the illustration from assistive technology", () => {
    render(EmptyState);

    const illustration = screen
      .getByTestId("empty")
      .querySelector(".bx--empty-state__illustration");
    expect(illustration).toHaveAttribute("aria-hidden", "true");
    expect(illustration?.querySelector("svg")).not.toBeNull();
  });

  it("renders a subtitle slot, such as one with a link", () => {
    render(EmptyState, { linkSubtitle: true });

    expect(screen.getByRole("link", { name: "the docs" })).toBeVisible();
  });

  it("omits the illustration, subtitle and actions when not given", () => {
    render(EmptyStateComponent, {
      titleText: "No projects yet",
      "data-testid": "empty",
    });

    const root = screen.getByTestId("empty");
    expect(root.querySelector(".bx--empty-state__illustration")).toBeNull();
    expect(root.querySelector(".bx--empty-state__subtitle")).toBeNull();
    expect(root.querySelector(".bx--empty-state__actions")).toBeNull();
  });

  it("names each suggestion with its number of results", async () => {
    const suggestions = [
      { id: "day", label: "Without", value: "Sat, Dec 12", count: 1 },
      { id: "amount", label: "Without", value: "€18,450.00", count: 3735 },
      { id: "help", value: "Ask support" },
    ];
    const select = vi.fn();
    render(EmptyStateSuggestions, { suggestions, select });

    for (const name of [
      "Without Sat, Dec 12, 1 result",
      "Without €18,450.00, 3,735 results",
      "Ask support",
    ]) {
      expect(screen.getByRole("button", { name })).toBeVisible();
    }
    await user.click(screen.getByText("€18,450.00"));
    expect(select).toHaveBeenCalledExactlyOnceWith(suggestions[1]);
  });

  it("counts with `resultsText`", () => {
    render(EmptyStateComponent, {
      suggestions: [{ id: 0, label: "Without", value: "Oslo", count: 2 }],
      resultsText: (count: number) => `${count} payments`,
    });

    expect(
      screen.getByRole("button", { name: "Without Oslo, 2 payments" }),
    ).toBeVisible();
  });
});
