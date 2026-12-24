import { render, screen } from "@testing-library/svelte";
import { createMessages } from "carbon-components-svelte/Notification/messages.js";
import type { NotificationQueueApi } from "carbon-components-svelte/Notification/notification-queue-context.js";
import { tick } from "svelte";
import NotificationQueueContext from "./NotificationQueueContext.test.svelte";
import NotificationQueueContextChild from "./NotificationQueueContextChild.test.svelte";

describe("getNotificationQueue", () => {
  it("gives a component inside the queue its methods and its list", async () => {
    let queue!: NotificationQueueApi;
    const messages = createMessages();
    render(NotificationQueueContext, {
      messages,
      onQueue: (value: NotificationQueueApi) => {
        queue = value;
      },
    });
    expect(queue.messages).toBe(messages);

    const id = queue.add({ title: "Copied" });
    await tick();
    expect(screen.getByText("Copied")).toBeInTheDocument();
    expect(queue.remove(id)).toBe(true);
    await tick();
    expect(screen.queryByText("Copied")).not.toBeInTheDocument();
  });

  it("leaves a toast on the page alone", async () => {
    vi.useFakeTimers();
    try {
      render(NotificationQueueContext, { onQueue: () => {} });
      // Only a toast of the queue times out with an action.
      await vi.advanceTimersByTimeAsync(1000);
      expect(screen.getByText("On the page")).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it("throws without a queue", () => {
    expect(() =>
      render(NotificationQueueContextChild, { onQueue: () => {} }),
    ).toThrow("getNotificationQueue() must be called inside");
  });
});
