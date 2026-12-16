import { render, screen } from "@testing-library/svelte";
import EmptyStateComponent from "../../src/EmptyState/EmptyState.svelte";
import { user } from "../utils/user";
import EmptyStateKind from "./EmptyState.kind.test.svelte";
import EmptyStateKindTranslate from "./EmptyState.kind.translate.test.svelte";
import EmptyState from "./EmptyState.test.svelte";
import EmptyStateTitleChildren from "./EmptyState.titleChildren.test.svelte";
import EmptyStateInSection from "./EmptyStateInSection.test.svelte";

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
    render(EmptyState, { withSlots: false });

    expect(
      screen.getByText(
        "Projects hold the files and people for one piece of work.",
      ),
    ).toHaveClass("bx--empty-state__subtitle");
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
    render(EmptyState, { withSlots: false, subtitleText: "" });

    const root = screen.getByTestId("empty");
    expect(root.querySelector(".bx--empty-state__illustration")).toBeNull();
    expect(root.querySelector(".bx--empty-state__subtitle")).toBeNull();
    expect(root.querySelector(".bx--empty-state__actions")).toBeNull();
  });

  it("applies the small size", () => {
    render(EmptyState, { size: "sm" });

    expect(screen.getByTestId("empty")).toHaveClass("bx--empty-state--sm");
  });

  describe("kind", () => {
    const root = () => screen.getByTestId("empty");

    it.each([
      ["error", "Something went wrong", "This content couldn't load."],
      ["permission", "You don't have access", "Ask an administrator"],
      ["not-found", "Not found", "It may have been moved or deleted."],
      ["no-data", "No data yet", "Add data to see it here."],
      ["offline", "You're offline", "Connect to the internet"],
    ] as const)(
      "sets the title and subtitle of %s",
      (kind, title, subtitle) => {
        render(EmptyStateKind, { kind });

        expect(
          screen.getByRole("heading", { level: 3, name: title }),
        ).toBeVisible();
        expect(
          root().querySelector(".bx--empty-state__subtitle"),
        ).toHaveTextContent(subtitle);
      },
    );

    it("lets `titleText` and `subtitleText` replace the preset", () => {
      render(EmptyStateKind, {
        kind: "permission",
        titleText: "You don't have access to Billing",
        subtitleText: "Ask a workspace admin.",
      });

      expect(
        screen.getByRole("heading", {
          name: "You don't have access to Billing",
        }),
      ).toBeVisible();
      expect(root()).toHaveTextContent("Ask a workspace admin.");
      expect(root()).not.toHaveTextContent("Ask an administrator");
    });

    it("lets the title and subtitle slots replace the preset", () => {
      render(EmptyStateKind, { kind: "error", slots: "text" });

      expect(
        screen.getByRole("heading", { name: "Billing is unavailable" }),
      ).toBeVisible();
      expect(screen.getByRole("link", { name: "status page" })).toBeVisible();
      expect(root()).not.toHaveTextContent("Something went wrong");
    });

    it("shows a Retry button for errors that dispatches `retry`", async () => {
      render(EmptyStateKind, { kind: "error" });

      const retry = screen.getByRole("button", { name: "Retry" });
      expect(retry.parentElement).toHaveClass("bx--empty-state__actions");
      await user.click(retry);
      expect(screen.getByTestId("retries")).toHaveTextContent("1");
    });

    it("names the Retry button with `retryText`", () => {
      render(EmptyStateKind, { kind: "error", retryText: "Reload" });

      expect(screen.getByRole("button", { name: "Reload" })).toBeVisible();
    });

    it("replaces Retry with the actions in the default slot", () => {
      render(EmptyStateKind, { kind: "error", slots: "actions" });

      expect(screen.queryByRole("button", { name: "Retry" })).toBeNull();
      expect(
        screen.getByRole("button", { name: "Contact support" }),
      ).toBeVisible();
    });

    it("shows no actions for kinds other than error", () => {
      render(EmptyStateKind, { kind: "offline" });

      expect(root().querySelector(".bx--empty-state__actions")).toBeNull();
    });

    it("keeps the preset and a small Retry button at the small size", () => {
      render(EmptyStateKind, { kind: "error", size: "sm" });

      expect(root()).toHaveClass("bx--empty-state--sm");
      expect(
        screen.getByRole("heading", { name: "Something went wrong" }),
      ).toBeVisible();
      expect(screen.getByRole("button", { name: "Retry" })).toHaveClass(
        "bx--btn--sm",
      );
    });

    it("translates the preset with `translateWithId`", () => {
      render(EmptyStateKind, {
        kind: "no-data",
        translateWithId: (id) =>
          id === "noDataTitle" ? "Noch keine Daten" : "Daten hinzufügen.",
      });

      expect(
        screen.getByRole("heading", { name: "Noch keine Daten" }),
      ).toBeVisible();
      expect(root()).toHaveTextContent("Daten hinzufügen.");
    });

    it("translates through `setTranslateContext`, keeping English for unset ids", () => {
      render(EmptyStateKindTranslate, {
        translate: (id: string) =>
          id === "offlineTitle" ? "Vous êtes hors ligne" : undefined,
      });

      expect(
        screen.getByRole("heading", { name: "Vous êtes hors ligne" }),
      ).toBeVisible();
      expect(screen.getByText(/Connect to the internet/)).toHaveClass(
        "bx--empty-state__subtitle",
      );
    });
  });
});
