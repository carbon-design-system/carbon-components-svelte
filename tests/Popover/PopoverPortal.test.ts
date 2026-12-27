import { render, screen } from "@testing-library/svelte";
import { tick } from "svelte";
import PopoverPortal from "./PopoverPortal.test.svelte";
import { clipBox, stubClippedWindow } from "./helpers";

const popover = () => document.getElementById("pop");

describe("Popover in a portal", () => {
  afterEach(() => vi.restoreAllMocks());

  it("renders outside its anchor with its classes", () => {
    render(PopoverPortal, { props: { portalPopover: true } });

    expect(screen.getByTestId("anchor")).not.toContainElement(popover());
    expect(popover()).toHaveClass(
      "bx--popover",
      "bx--popover--portal",
      "bx--popover--open",
      "bx--popover--bottom-left",
      "bx--popover--caret",
    );
  });

  // In Svelte 3 and 4, a `class` in a spread replaces a static `class`.
  it.each([
    [true, "in a portal"],
    [false, "in place"],
  ])(
    "keeps a consumer class with its own (portalPopover %s, %s)",
    (portalPopover) => {
      render(PopoverPortal, {
        props: { portalPopover, className: "custom" },
      });

      expect(popover()).toHaveClass(
        "custom",
        "bx--popover",
        "bx--popover--open",
        "bx--popover--bottom-left",
      );
    },
  );

  it("places a closed portalled popover nowhere", () => {
    render(PopoverPortal, { props: { portalPopover: true, open: false } });

    expect(popover()).toBeNull();
  });

  describe("when a box around it would cut it off", () => {
    beforeEach(stubClippedWindow);

    // Fit on a tick, then move to the portal on the next.
    async function settle() {
      await tick();
      await tick();
      await tick();
    }

    it("moves to a portal for that open", async () => {
      const { rerender } = render(PopoverPortal, { props: { open: false } });
      clipBox();
      await rerender({ open: true });
      await settle();

      expect(screen.getByTestId("box")).not.toContainElement(popover());
      expect(popover()).toHaveClass("bx--popover--portal");

      // Closed, it is back in place for the next open.
      await rerender({ open: false });
      expect(screen.getByTestId("anchor")).toContainElement(popover());
      expect(popover()).not.toHaveClass("bx--popover--open");
    });

    it("stays in place with portalPopover false", async () => {
      const { rerender } = render(PopoverPortal, {
        props: { open: false, portalPopover: false },
      });
      clipBox();
      await rerender({ open: true });
      await settle();

      expect(screen.getByTestId("anchor")).toContainElement(popover());
    });
  });
});
