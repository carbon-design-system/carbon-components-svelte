import { act, fireEvent, render, screen } from "@testing-library/svelte";
import type { ComponentProps } from "svelte";
import {
  createIdleTimer,
  type IdleTimer,
  type IdleTimerOptions,
} from "../../src/SessionTimeout/idle-timer.js";
import SessionTimeoutModal from "./SessionTimeoutModal.test.svelte";

const MIN = 60_000;
const CLOSE = "Close and stay signed in";
const T0 = new Date(2026, 11, 30, 10, 12).getTime();

const advance = (ms: number) =>
  act(() => vi.advanceTimersByTimeAsync(ms).then(() => undefined));
const button = (name: string) => screen.getByRole("button", { name });
const dialog = (name: string) => screen.getByRole("alertdialog", { name });
const isOpen = () =>
  document.querySelector(".bx--modal")?.classList.contains("is-visible");
const spoken = () =>
  [...document.querySelectorAll("[data-announcer] [role=status] > *")].map(
    (el) => el.textContent,
  );

describe("SessionTimeoutModal", () => {
  let timer: IdleTimer;
  let events: string[];

  function setup(
    timerOptions: Partial<IdleTimerOptions> = {},
    props: Partial<ComponentProps<SessionTimeoutModal>> = {},
  ) {
    events = [];
    timer = createIdleTimer({ timeout: 30 * MIN, ...timerOptions });
    return render(SessionTimeoutModal, {
      props: { timer, onevent: (name) => events.push(name), ...props },
    });
  }

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(T0);
  });

  afterEach(() => {
    timer.stop();
    vi.useRealTimers();
  });

  it("asks two minutes before the end, and counts down", async () => {
    setup();
    await advance(28 * MIN - 1);
    expect(isOpen()).toBe(false);
    await advance(1);
    expect(dialog("Are you still there?")).toHaveTextContent(
      "You are signed out in 2:00, because nothing happened here for 30 minutes.",
    );
    expect(button("Stay signed in")).toHaveFocus();
    await advance(3000);
    expect(screen.getByRole("timer")).toHaveTextContent("1:57");
  });

  it("starts the timer it is given later", async () => {
    const onExpire = vi.fn();
    const { rerender } = setup({ onExpire });
    const later = createIdleTimer({ expiresAt: T0 + MIN });
    await rerender({ timer: later });
    await advance(0);
    expect(isOpen()).toBe(true);
    later.stop();
    await advance(31 * MIN);
    expect(onExpire).not.toHaveBeenCalled();
  });

  it("gives no reason when the server set the end", async () => {
    setup({ timeout: undefined, expiresAt: T0 + MIN });
    await advance(0);
    expect(dialog("Are you still there?")).toHaveTextContent(
      "You are signed out in 1:00.",
    );
  });

  it.each([
    ["Escape", () => fireEvent.keyDown(button("Sign out"), { key: "Escape" })],
    ["the close button", () => fireEvent.click(button(CLOSE))],
    ["the button", () => fireEvent.click(button("Stay signed in"))],
  ])("stays signed in with %s", async (_, stay) => {
    setup();
    const opener = button("Page button");
    opener.focus();
    await advance(28 * MIN);
    await stay();
    await advance(1000);
    expect(isOpen()).toBe(false);
    expect(events).toEqual(["extend"]);
    expect(timer.remaining()).toBe(30 * MIN - 1000);
    expect(opener).toHaveFocus();
  });

  it("asks the server once, and keeps the focus while it waits", async () => {
    let reply = () => {};
    const onExtend = vi.fn(
      () => new Promise<void>((resolve) => (reply = resolve)),
    );
    setup({ onExtend });
    await advance(28 * MIN);
    await fireEvent.click(button("Stay signed in"));
    await fireEvent.keyDown(button("Sign out"), { key: "Escape" });
    expect(screen.getByRole("button", { name: /Loading/ })).toHaveFocus();
    expect(isOpen()).toBe(true);
    reply();
    await advance(1000);
    expect(onExtend).toHaveBeenCalledTimes(1);
    expect(events).toEqual(["extend"]);
    expect(isOpen()).toBe(false);
  });

  it("says that it didn't work, while the time goes on", async () => {
    setup({ onExtend: () => Promise.reject(new Error("503")) });
    await advance(28 * MIN);
    await fireEvent.click(button("Stay signed in"));
    await advance(1000);
    expect(screen.getByRole("alert")).toHaveTextContent("That didn't work.");
    expect(screen.getByRole("timer")).toHaveTextContent("1:59");
    expect(button("Stay signed in")).toHaveFocus();
    expect(events).toEqual([]);
  });

  it("becomes the way to sign in again when the time is up", async () => {
    setup({}, { options: { username: "ana.costa@harborenergy.example" } });
    await advance(30 * MIN);
    await advance(200);
    const ended = dialog("Sign in again");
    expect(ended).toHaveTextContent(/You were signed out at 10:42\sAM\./);
    expect(ended).toHaveTextContent("ana.costa@harborenergy.example");
    expect(screen.getByLabelText("Password")).toHaveFocus();
    expect(spoken().join()).toContain(
      "Sign in again. You were signed out at 10:42",
    );

    expect(screen.queryByRole("button", { name: CLOSE })).toBeNull();
    await fireEvent.keyDown(ended, { key: "Escape" });
    expect(isOpen()).toBe(true);

    await fireEvent.keyDown(screen.getByLabelText("Password"), {
      key: "Enter",
    });
    await fireEvent.click(button("Other account"));
    expect(events).toEqual(["signin", "signin:other"]);
  });

  it("focuses the button when there is no field", async () => {
    setup({}, { field: false });
    await advance(28 * MIN);
    button("Sign out").focus();
    await advance(2 * MIN);
    expect(button("Sign in")).toHaveFocus();
  });

  it("closes when a new session begins, and asks again in time", async () => {
    setup();
    const opener = button("Page button");
    opener.focus();
    await advance(30 * MIN);
    timer.reset();
    await advance(1000);
    expect(isOpen()).toBe(false);
    expect(opener).toHaveFocus();
    await advance(28 * MIN);
    dialog("Are you still there?");
  });

  it("ends the session when the user signs out", async () => {
    const onExpire = vi.fn();
    setup({ onExpire });
    await advance(29 * MIN);
    await fireEvent.click(button("Sign out"));
    expect(events).toEqual(["signout"]);
    expect(onExpire).toHaveBeenCalledWith({ reason: "signout", remote: false });
    expect(dialog("Sign in again")).toHaveTextContent(
      /You were signed out at 10:41/,
    );
  });

  it("names the day when the session ended before today", async () => {
    setup();
    await advance(0);
    vi.setSystemTime(T0 + 24 * 60 * MIN);
    window.dispatchEvent(new Event("focus"));
    await advance(0);
    expect(dialog("Sign in again")).toHaveTextContent(
      /You were signed out on December 30 at 10:42/,
    );
  });

  it("says the time at 60, 30 and 10 seconds only", async () => {
    setup();
    await advance(28 * MIN);
    const heard: string[] = [];
    for (let second = 0; second < 119; second++) {
      // eslint-disable-next-line no-await-in-loop -- one second after another
      await advance(1000);
      const text = spoken().join();
      if (text && heard.at(-1) !== text) heard.push(text);
    }
    expect(heard).toEqual([
      "You are signed out in 1 minute.",
      "You are signed out in 30 seconds.",
      "You are signed out in 10 seconds.",
    ]);
  });

  it("doesn't say a time that is no longer true", async () => {
    setup();
    await advance(28 * MIN);
    // A hidden tab: the clock moves on before the timer for 60 seconds runs.
    vi.setSystemTime(T0 + 29 * MIN + 40_000);
    await advance(1000);
    expect(spoken()).toEqual([]);
  });
});
