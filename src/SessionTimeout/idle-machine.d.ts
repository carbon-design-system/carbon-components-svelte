import type { IdleExpireReason, IdleStatus } from "./idle-timer.js";

/**
 * One deadline, a warning before it, and an end. It owns no timers and reads
 * no clock: every method takes the time to judge at, in ms.
 */
export interface IdleMachine {
  status(at: number): IdleStatus;
  remaining(at: number): number;
  /** Count activity at `at`. Whether it moved the deadline. */
  activity(at: number): boolean;
  /** The user chose to stay. Refused once the deadline has passed. */
  extend(at: number, deadline?: number): boolean;
  /**
   * Take over the later deadline of another tab. It is right even when this
   * tab's own has passed: a frozen tab never heard of the extension.
   */
  adopt(at: number, deadline: number): boolean;
  /** Set the end from the server. Activity stops moving it. */
  setDeadline(deadline: number): boolean;
  /** End the session. `false` when it had already ended. */
  expire(reason: IdleExpireReason, at: number): boolean;
  /** Begin a new session, with an end of its own when the server set it. */
  reset(at: number, deadline?: number): void;
  snapshot(): {
    /** When the session ends, or ended. */
    deadline: number;
    /** The idle time behind the deadline. `null` when the server set it. */
    idleFor: number | null;
    expired: IdleExpireReason | null;
    serverDriven: boolean;
  };
  /** The next time the status changes by itself. `null` once it ended. */
  nextBoundary(at: number): number | null;
}

export function createIdleMachine(options: {
  /** `Infinity` when only the server moves the deadline. */
  timeout?: number;
  warnBefore?: number;
  startAt: number;
  /** A deadline from the server. */
  deadline?: number;
}): IdleMachine;
