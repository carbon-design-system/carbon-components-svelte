import type { Readable } from "svelte/store";

export type IdleStatus = "active" | "warning" | "expired";
export type IdleExpireReason = "timeout" | "signout";
export type IdleDeadline = Date | number;
export type IdleServerTime = {
  expiresAt: IdleDeadline;
  /** The server's current time, to correct a clock that is off. */
  serverNow?: IdleDeadline;
};
export type IdleExtendResult = IdleDeadline | IdleServerTime;

export interface IdleState {
  status: IdleStatus;
  /**
   * When the session ends on this device's clock, or when it ended.
   * `null` while the status is `"active"`.
   */
  expiresAt: Date | null;
  /**
   * The idle time in ms that ends the session. `null` when the server set the
   * end, or the user signed out.
   */
  idleFor: number | null;
  /** Why it ended. */
  reason: IdleExpireReason | null;
  /** Whether another tab ended it. */
  remote: boolean;
  /** Whether the user waits for the answer of `onExtend`. */
  extending: boolean;
  /** What `onExtend` threw the last time the user chose to stay. */
  error: unknown;
}

export interface IdleTimerOptions {
  /**
   * Idle time in ms before the user is signed out.
   * Required unless `expiresAt` is set.
   */
  timeout?: number;
  /**
   * Warn this long before the end, in ms. Default 120000.
   * WCAG 2.2.1 wants at least 20 seconds.
   */
  warnBefore?: number;
  /**
   * End the session at this time instead, such as a token's `exp`.
   * Activity then does not move it.
   */
  expiresAt?: IdleDeadline;
  /** The server's current time for `expiresAt`, to correct a clock that is off. */
  serverNow?: IdleDeadline;
  /**
   * Events that count as activity. Default `pointerdown`, `keydown`, `wheel`,
   * and `visibilitychange` when the tab is shown.
   */
  events?: ReadonlyArray<string>;
  /** Ignore activity within this many ms of the last one counted. Default 1000. */
  throttle?: number;
  /** Share activity, extension and sign-out with the other tabs of this origin. */
  crossTab?: boolean;
  /**
   * Names the channel and storage key that `crossTab` uses.
   * Default `"carbon-idle-timer"`.
   */
  channelName?: string;
  /**
   * With `onExtend`, call it for activity at most this often, in ms. Default
   * half the time before the warning. `false` to call it only when the user
   * chooses to stay.
   */
  heartbeat?: number | false;
  /**
   * Tell the server the user is here. Return the new end of the session if
   * the server sets it; return nothing for `timeout` from now. A throw
   * keeps the warning up.
   */
  onExtend?: (info: {
    reason: "user" | "activity";
  }) => void | IdleExtendResult | Promise<void | IdleExtendResult>;
  /** The warning started. */
  onWarn?: () => void;
  /**
   * The session ended. It runs in every tab; call the server for
   * `remote: false` only.
   */
  onExpire?: (info: { reason: IdleExpireReason; remote: boolean }) => void;
  /** `onExtend` threw. */
  onError?: (error: unknown) => void;
}

export interface IdleTimer extends Readable<IdleState> {
  /**
   * Start watching. Does nothing on the server. Returns a function that stops
   * it once everything that started it has stopped it.
   */
  start(): () => void;
  /** Stop watching. The session keeps its end, and `start` goes on with it. */
  stop(): void;
  /**
   * Count activity now, such as for input the listeners cannot see.
   * Ignored once the warning has started.
   */
  activity(): void;
  /**
   * Keep the session going. With `onExtend`, the server is asked first.
   * Resolves to whether the session was extended.
   */
  extend(): Promise<boolean>;
  /** End the session now, in every tab. */
  signOut(): void;
  /**
   * End the session at a server time, such as a token's `exp`. Pass the
   * server's current time as `serverNow` to correct a clock that is off.
   */
  setExpiresAt(
    expiresAt: IdleDeadline,
    options?: { serverNow?: IdleDeadline },
  ): boolean;
  /**
   * Begin a new session in every tab, after the same person signed in again.
   * Pass `expiresAt` when the server sets its end.
   */
  reset(session?: IdleServerTime): void;
  /** The time left, in ms. `Infinity` before `start()`. */
  remaining(): number;
  /** The end of the session on this device's clock, or `null` before `start()`. */
  expiresAt(): Date | null;
}

/**
 * Watch for a user who has gone idle, warn before the session ends, and end
 * it. A Svelte store of `IdleState` with methods.
 *
 * Nothing runs until `start()`, and `start()` does nothing on the server.
 * Time is judged by the clock at every check, so a hidden tab whose timers
 * are throttled, or a laptop that slept, is right as soon as it wakes.
 */
export function createIdleTimer(options: IdleTimerOptions): IdleTimer;
