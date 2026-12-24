import type { NotificationData } from "./NotificationQueue.svelte.js";
import type { Messages } from "./messages.js";

/** The methods of a `NotificationQueue`, as `bind:this` exposes them. */
export interface NotificationQueueApi {
  add: (notification: NotificationData) => string;
  update: (id: string, patch: Partial<NotificationData>) => boolean;
  remove: (id: string) => boolean;
  clear: () => void;
  /** The list that the queue shows toasts for. */
  readonly messages: Messages | undefined;
}

/**
 * Get the nearest `NotificationQueue` around the calling component. Call it
 * while the component initializes. Throws when there is none.
 */
export function getNotificationQueue(): NotificationQueueApi;
