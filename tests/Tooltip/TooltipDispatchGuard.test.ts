import { render, screen } from "@testing-library/svelte";
import Toggletip from "../Toggletip/Toggletip.test.svelte";
import TooltipDefinition from "../TooltipDefinition/TooltipDefinition.test.svelte";
import TooltipIcon from "../TooltipIcon/TooltipIcon.test.svelte";
import {
  absorbUnhandledRejection,
  flushRejectionQueue,
  isConsumerBoom,
} from "../utils/absorb-unhandled-rejection";
import { user } from "../utils/user";
import Tooltip from "./TooltipDispatchGuard.test.svelte";

describe.each([
  [
    "Tooltip",
    Tooltip,
    () => user.keyboard("{Tab}"),
    () => user.keyboard("{Escape}"),
  ],
  [
    "TooltipIcon",
    TooltipIcon,
    () => user.hover(screen.getByRole("button")),
    () => user.unhover(screen.getByRole("button")),
  ],
  [
    "TooltipDefinition",
    TooltipDefinition,
    () => user.hover(screen.getByText("Tooltip trigger")),
    () => user.unhover(screen.getByText("Tooltip trigger")),
  ],
  [
    "Toggletip",
    Toggletip,
    () => user.click(screen.getByRole("button", { name: "Information" })),
    () => user.click(screen.getByRole("button", { name: "Information" })),
  ],
])("%s dispatch guard", (_name, Fixture, open, close) => {
  it("dispatches open exactly once when on:open throws", async () => {
    const onOpen = vi.fn(() => {
      throw new Error("consumer boom");
    });
    const trap = absorbUnhandledRejection(isConsumerBoom);

    render(Fixture, { props: { open: false, onOpen } });

    try {
      await open();
    } catch {
      // Framework-version-dependent: some Svelte versions surface this
      // synchronously here, others only via absorbUnhandledRejection below.
    }
    await Promise.race([trap.wait, flushRejectionQueue()]);
    trap.dispose();

    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it("dispatches open then close in order across a full cycle", async () => {
    const onOpen = vi.fn();
    const onClose = vi.fn();

    render(Fixture, { props: { open: false, onOpen, onClose } });

    await open();
    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();

    await close();
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
