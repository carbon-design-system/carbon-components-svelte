import { screen } from "@testing-library/svelte";
import { tick } from "svelte";
import { flushProgrammaticClose, getOverlay } from "../utils/modal";
import { user } from "../utils/user";

/** Ways to close an open Modal, keyed by the `close` event's `trigger` detail. */
export const closeVia = {
  "close-button": async () => {
    await user.click(screen.getByLabelText("Close the modal"));
    await tick();
  },
  "escape-key": async () => {
    await user.keyboard("{Escape}");
    await tick();
  },
  "outside-click": async () => {
    await user.click(getOverlay());
    await tick();
  },
  programmatic: async (
    rerender: (props: { open: boolean }) => Promise<void>,
  ) => {
    await rerender({ open: false });
    await flushProgrammaticClose();
  },
};
