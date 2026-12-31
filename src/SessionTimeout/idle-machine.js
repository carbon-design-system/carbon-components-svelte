// @ts-check

/** @type {typeof import("./idle-machine.js").createIdleMachine} */
export function createIdleMachine({
  timeout = Number.POSITIVE_INFINITY,
  warnBefore = 0,
  startAt,
  deadline,
}) {
  let serverDriven = deadline != null;
  let end = deadline ?? startAt + timeout;
  let last = startAt;
  /** @type {null | import("./idle-timer.js").IdleExpireReason} */
  let expired = null;

  /** @type {import("./idle-machine.js").IdleMachine} */
  const machine = {
    status(at) {
      if (expired !== null || at >= end) return "expired";
      return at >= end - warnBefore ? "warning" : "active";
    },
    remaining(at) {
      return expired === null ? Math.max(0, end - at) : 0;
    },
    activity(at) {
      if (serverDriven || at <= last || machine.status(at) !== "active") {
        return false;
      }
      last = at;
      end = at + timeout;
      return true;
    },
    extend(at, nextDeadline) {
      if (machine.status(at) === "expired") return false;
      const next = nextDeadline ?? at + timeout;
      if (!Number.isFinite(next)) return false;
      if (nextDeadline == null) serverDriven = false;
      last = Math.max(last, at);
      end = next;
      return true;
    },
    adopt(at, nextDeadline) {
      if (expired !== null || !(nextDeadline > end)) return false;
      last = Math.max(last, at);
      end = nextDeadline;
      return true;
    },
    setDeadline(nextDeadline) {
      if (expired !== null || !Number.isFinite(nextDeadline)) return false;
      serverDriven = true;
      end = nextDeadline;
      return true;
    },
    expire(reason, at) {
      if (expired !== null) return false;
      expired = reason;
      if (reason === "signout") {
        serverDriven = true;
        end = at;
      }
      return true;
    },
    reset(at, nextDeadline) {
      expired = null;
      serverDriven = nextDeadline != null;
      last = at;
      end = nextDeadline ?? at + timeout;
    },
    snapshot() {
      return {
        deadline: end,
        idleFor: !serverDriven && end === last + timeout ? timeout : null,
        expired,
        serverDriven,
      };
    },
    nextBoundary(at) {
      const status = machine.status(at);
      if (status === "expired") return null;
      return status === "warning" ? end : end - warnBefore;
    },
  };
  return machine;
}
