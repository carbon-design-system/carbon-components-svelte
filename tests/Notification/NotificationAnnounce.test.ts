import { render, screen, within } from "@testing-library/svelte";
import { tick } from "svelte";
import { ANNOUNCER_READY_DELAY_MS } from "../../src/constants/timing.js";
import NotificationAnnounce from "./NotificationAnnounce.test.svelte";
import NotificationQueue from "./NotificationQueue.test.svelte";

const region = () => document.querySelector("[data-announcer] > *");
const spoken = () =>
  Array.from(region()?.children ?? [], (message) => message.textContent);
const TEXT = "Success Instance created worker-fra-04 is starting";

describe("announcing a notification", () => {
  it("has a region before the first toast, and says each toast once", async () => {
    const { component } = render(NotificationQueue);
    const { queue } = component;
    assert(queue);
    expect(region()).toHaveAttribute("aria-live", "polite");
    expect(spoken()).toEqual([]);

    const id = queue.add({
      kind: "success",
      title: "Instance created",
      subtitle: "worker-fra-04 is starting",
    });
    await tick();
    expect(spoken()).toEqual([TEXT]);
    expect(screen.getAllByRole("status")).toEqual([region()]);

    queue.add({ kind: "info", title: "Synced" });
    await tick();
    expect(spoken()).toEqual([TEXT, "Information Synced"]);

    queue.update(id, { subtitle: "worker-fra-04 is ready" });
    await tick();
    await tick();
    expect(spoken()).toEqual([
      "Information Synced",
      "Success Instance created worker-fra-04 is ready",
    ]);
  });

  it("goes into an open modal dialog, which hides the rest of the page", async () => {
    vi.useFakeTimers();
    const dialog = document.createElement("div");
    dialog.setAttribute("role", "dialog");
    dialog.setAttribute("aria-modal", "true");
    dialog.innerHTML = "<button>Save</button>";
    try {
      const { component } = render(NotificationQueue);
      document.body.append(dialog);
      dialog.querySelector("button")?.focus();
      assert(component.queue);
      component.queue.add({ kind: "info", title: "Synced" });
      await tick();
      vi.advanceTimersByTime(ANNOUNCER_READY_DELAY_MS);
      expect(within(dialog).getByRole("status")).toHaveTextContent(
        "Information Synced",
      );
    } finally {
      dialog.remove();
      vi.useRealTimers();
    }
  });

  for (const type of ["toast", "inline"] as const) {
    it(`says a notification that opens later (${type})`, async () => {
      const { rerender } = render(NotificationAnnounce, { props: { type } });
      expect(region()).toBeInTheDocument();
      await rerender({ open: true });
      expect(spoken()).toEqual([TEXT]);
      expect(screen.getAllByRole("status")).toEqual([region()]);
    });
  }
});
