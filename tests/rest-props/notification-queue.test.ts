import { render, screen } from "@testing-library/svelte";
import { tick } from "svelte";
import NotificationQueue from "../aria-forwarding/fixtures/NotificationQueue.test.svelte";
import { expectProbe, probe } from "./probe";

describe("NotificationQueue rest props", () => {
  it("forwards rest props to the region", async () => {
    render(NotificationQueue, {
      props: { ...probe, "aria-label": "Alerts" },
    });
    await tick();

    const region = expectProbe("div", "bx--notification-queue");
    expect(region).toBe(screen.getByRole("region"));
    expect(region).toHaveAccessibleName("Alerts");
    // The queue's own position styles stay next to the consumer's.
    expect(region.style.position).toBe("fixed");
  });
});
