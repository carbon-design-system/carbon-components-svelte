import { render, screen, waitFor } from "@testing-library/svelte";
import { tick } from "svelte";
import EmptyStateComponent from "../../src/EmptyState/EmptyState.svelte";
import { user } from "../utils/user";
import EmptyStateFocus from "./EmptyState.focus.test.svelte";
import EmptyStateKind from "./EmptyState.kind.test.svelte";
import EmptyStateKindTranslate from "./EmptyState.kind.translate.test.svelte";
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

  describe("kind", () => {
    const root = () => screen.getByTestId("empty");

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

  describe("focus after its button is gone", () => {
    const gone = () =>
      waitFor(() => expect(screen.queryByRole("heading")).toBeNull());

    it.each(["Retry", "Last month"])(
      "moves to the closest element that is left after %s",
      async (name) => {
        render(EmptyStateFocus, {
          load: () => new Promise<void>((resolve) => setTimeout(resolve, 20)),
        });

        await user.click(screen.getByRole("button", { name }));
        await gone();

        const region = screen.getByRole("region", { name: "Reports" });
        await waitFor(() => expect(region).toHaveFocus());

        await user.tab();
        expect(screen.getByRole("link")).toHaveFocus();
        expect(region).not.toHaveAttribute("tabindex");
      },
    );

    it("stays where the page or the user put it", async () => {
      const { unmount } = render(EmptyStateFocus, {
        loaded: () => screen.getByLabelText("Search").focus(),
      });
      await user.click(screen.getByRole("button", { name: "Retry" }));
      await gone();
      expect(screen.getByLabelText("Search")).toHaveFocus();
      unmount();

      let finish = () => {};
      render(EmptyStateFocus, {
        load: () =>
          new Promise<void>((resolve) => {
            finish = resolve;
          }),
      });
      await user.click(screen.getByRole("button", { name: "Retry" }));
      await user.click(document.body);
      finish();
      await gone();
      await tick();
      expect(document.body).toHaveFocus();
    });
  });
});
