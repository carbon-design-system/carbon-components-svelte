import {
  RELATIVE_TIME_MAX_WAIT_MS,
  RELATIVE_TIME_REFRESH_GAP_MS,
} from "../../src/constants/timing.js";
import { subscribeRelativeTimeTick } from "../../src/utils/relative-time-timer-pool.js";

const start = Date.parse("2026-09-13T12:00:00Z");

/** A consumer whose text changes every `period` ms after `start`. */
function every(period: number) {
  return (now: number) => now + period - ((now - start) % period);
}

describe("subscribeRelativeTimeTick", () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: start });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("shares one timer, and calls back only the consumers whose change has come", () => {
    const second = vi.fn();
    const minute = vi.fn();

    const unsubscribeSecond = subscribeRelativeTimeTick(every(1000), second);
    const unsubscribeMinute = subscribeRelativeTimeTick(every(60_000), minute);
    expect(vi.getTimerCount()).toBe(1);

    vi.advanceTimersByTime(1000);
    expect(second).toHaveBeenCalledTimes(1);
    expect(minute).not.toHaveBeenCalled();

    vi.advanceTimersByTime(59_000);
    expect(second).toHaveBeenCalledTimes(60);
    expect(minute).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(1);

    unsubscribeSecond();
    expect(vi.getTimerCount()).toBe(1);

    unsubscribeMinute();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("moves the timer sooner for a consumer that changes sooner", () => {
    const later = vi.fn();
    const sooner = vi.fn();
    const unsubscribeLater = subscribeRelativeTimeTick(
      () => start + 60_000,
      later,
    );
    const unsubscribeSooner = subscribeRelativeTimeTick(every(1000), sooner);

    vi.advanceTimersByTime(1000);
    expect(sooner).toHaveBeenCalledTimes(1);
    expect(later).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(1);

    unsubscribeLater();
    unsubscribeSooner();
  });

  it("reads the clock when it fires, and catches up a timer that fired late", () => {
    const second = vi.fn();
    const unsubscribe = subscribeRelativeTimeTick(every(1000), second);

    // The clock runs on while the timer is held back, as in a background tab.
    vi.setSystemTime(start + 10_500);
    vi.advanceTimersByTime(1000);

    // One call brings the text up to date; the next change is at 12 s.
    expect(second).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(499);
    expect(second).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(1);
    expect(second).toHaveBeenCalledTimes(2);

    unsubscribe();
  });

  it("caps a far-off wait and checks again without calling back", () => {
    const callback = vi.fn();
    const unsubscribe = subscribeRelativeTimeTick(
      () => start + 2 ** 31 * 10,
      callback,
    );

    vi.advanceTimersByTime(0);
    expect(callback).not.toHaveBeenCalled();

    vi.advanceTimersByTime(RELATIVE_TIME_MAX_WAIT_MS);
    expect(callback).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(1);

    unsubscribe();
  });

  it("keeps refreshes the gap apart, so close changes update together", () => {
    const first = vi.fn();
    const second = vi.fn();
    const unsubscribeFirst = subscribeRelativeTimeTick(
      () => start + 1000,
      first,
    );
    const unsubscribeSecond = subscribeRelativeTimeTick(
      () => start + 1010,
      second,
    );

    vi.advanceTimersByTime(1010);
    expect(first).toHaveBeenCalledTimes(1);
    expect(second).not.toHaveBeenCalled();

    vi.advanceTimersByTime(RELATIVE_TIME_REFRESH_GAP_MS - 10);
    expect(second).toHaveBeenCalledTimes(1);

    unsubscribeFirst();
    unsubscribeSecond();
  });

  it("lets a consumer unsubscribe from its own callback", () => {
    const other = vi.fn();
    const unsubscribeOther = subscribeRelativeTimeTick(every(1000), other);
    const unsubscribe = subscribeRelativeTimeTick(every(1000), () => {
      unsubscribe();
    });

    vi.advanceTimersByTime(2000);
    expect(other).toHaveBeenCalledTimes(2);

    unsubscribeOther();
    expect(vi.getTimerCount()).toBe(0);
  });

  describe("visibilitychange", () => {
    function setHidden(hidden: boolean) {
      Object.defineProperty(document, "hidden", {
        value: hidden,
        configurable: true,
      });
      document.dispatchEvent(new Event("visibilitychange"));
    }

    afterEach(() => {
      setHidden(false);
    });

    it("pauses while hidden, catches up at once on visible, then keeps going", () => {
      const callback = vi.fn();
      const unsubscribe = subscribeRelativeTimeTick(every(1000), callback);

      setHidden(true);
      vi.advanceTimersByTime(5000);
      expect(callback).not.toHaveBeenCalled();
      expect(vi.getTimerCount()).toBe(0);

      setHidden(false);
      expect(callback).toHaveBeenCalledTimes(1);

      vi.advanceTimersByTime(1000);
      expect(callback).toHaveBeenCalledTimes(2);

      unsubscribe();
    });

    it("starts paused when already hidden at subscribe time", () => {
      setHidden(true);
      const callback = vi.fn();
      const unsubscribe = subscribeRelativeTimeTick(every(1000), callback);
      expect(vi.getTimerCount()).toBe(0);

      vi.advanceTimersByTime(1000);
      setHidden(false);
      expect(callback).toHaveBeenCalledTimes(1);
      expect(vi.getTimerCount()).toBe(1);

      unsubscribe();
    });

    it("calls back on visible only the consumers whose change has come", () => {
      const second = vi.fn();
      const minute = vi.fn();
      const unsubscribeSecond = subscribeRelativeTimeTick(every(1000), second);
      const unsubscribeMinute = subscribeRelativeTimeTick(
        every(60_000),
        minute,
      );

      setHidden(true);
      vi.advanceTimersByTime(5000);
      setHidden(false);

      expect(second).toHaveBeenCalledTimes(1);
      expect(minute).not.toHaveBeenCalled();

      unsubscribeSecond();
      unsubscribeMinute();
    });

    it("does not stack timers on a redundant visible event", () => {
      const unsubscribe = subscribeRelativeTimeTick(every(1000), vi.fn());

      setHidden(false);
      expect(vi.getTimerCount()).toBe(1);

      unsubscribe();
      expect(vi.getTimerCount()).toBe(0);
    });

    it("cleans up when the last consumer unsubscribes while hidden", () => {
      const unsubscribe = subscribeRelativeTimeTick(every(1000), vi.fn());
      setHidden(true);
      unsubscribe();
      expect(() => setHidden(false)).not.toThrow();
      expect(vi.getTimerCount()).toBe(0);
    });

    describe("listener lifecycle", () => {
      let add: ReturnType<typeof vi.spyOn>;
      let remove: ReturnType<typeof vi.spyOn>;
      const count = (spy: { mock: { calls: unknown[][] } }) =>
        spy.mock.calls.filter(([type]) => type === "visibilitychange").length;

      beforeEach(() => {
        add = vi.spyOn(document, "addEventListener");
        remove = vi.spyOn(document, "removeEventListener");
      });

      afterEach(() => {
        vi.restoreAllMocks();
      });

      it("adds one shared listener and removes it once the last consumer unsubscribes", () => {
        const unsubscribeA = subscribeRelativeTimeTick(every(1000), vi.fn());
        const unsubscribeB = subscribeRelativeTimeTick(every(60_000), vi.fn());
        expect(count(add)).toBe(1);

        unsubscribeA();
        expect(count(remove)).toBe(0);

        unsubscribeB();
        expect(count(remove)).toBe(1);
      });
    });
  });
});
