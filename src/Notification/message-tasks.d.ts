import type { Messages } from "./messages.js";

/** The parts of a list of messages that follow a promise. */
export function createMessageTasks(
  messages: Pick<Messages, "add" | "update" | "remove">,
): Pick<Messages, "promise" | "undoable">;
