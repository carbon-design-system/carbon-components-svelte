import { fireEvent, render, screen } from "@testing-library/svelte";
import { focusQuietly } from "../../src/utils/focus.js";
import { cssShowsTooltip } from "../utils/css-shows-tooltip";
import { openTooltips } from "../utils/open-tooltips";
import HideTooltip from "./hideTooltip.test.svelte";

/** Longer than either tooltip's enter delay. */
const ENTER = 300;

const cases = [
  { component: "button" },
  { component: "button", portalTooltip: true },
  { component: "file" },
] as const;

// As a trigger does that sets `hideTooltip` while its menu is open.
describe.each(cases)(
  "hideTooltip turned off on $component, portalTooltip $portalTooltip",
  (props) => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    function setup() {
      const { rerender } = render(HideTooltip, { props });
      const trigger = screen.getByRole("button", { name: "Add" });
      return {
        trigger,
        hide: (hideTooltip: boolean) => rerender({ hideTooltip }),
        hover: async () => {
          await fireEvent.mouseEnter(trigger);
          await vi.advanceTimersByTimeAsync(ENTER);
        },
        shown: () => openTooltips().length > 0 || cssShowsTooltip(trigger),
      };
    }

    it("stays closed under the pointer until it comes back", async () => {
      const { trigger, hide, hover, shown } = setup();

      await hover();
      expect(shown()).toBe(true);

      await hide(true);
      await hide(false);
      await vi.advanceTimersByTimeAsync(ENTER);
      expect(shown()).toBe(false);

      await fireEvent.mouseLeave(trigger);
      await hover();
      expect(shown()).toBe(true);
    });

    it("stays closed for focus that came back while it was on", async () => {
      const { trigger, hide, hover, shown } = setup();

      await hover();
      await hide(true);
      await fireEvent.mouseLeave(trigger);
      focusQuietly(trigger);
      await hide(false);
      await vi.advanceTimersByTimeAsync(ENTER);
      expect(trigger).toHaveFocus();
      expect(shown()).toBe(false);

      trigger.blur();
      trigger.focus();
      await vi.advanceTimersByTimeAsync(0);
      expect(shown()).toBe(true);
    });
  },
);
