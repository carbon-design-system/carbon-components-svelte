// @ts-check
import { getContext } from "svelte";

/** @returns {import("./notification-queue-context.d.ts").NotificationQueueApi} */
export function getNotificationQueue() {
  const queue = getContext("carbon:NotificationQueueApi");
  if (!queue) {
    throw new Error(
      "getNotificationQueue() must be called inside a NotificationQueue.",
    );
  }
  return queue;
}
