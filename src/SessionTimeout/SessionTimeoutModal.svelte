<script>
  /**
   * @restProps {div}
   * @slot {{}} signIn - The way to sign in again, such as a `PasswordInput`. Shown once the session has ended. Its first field gets the focus.
   * @event {null} extend - Dispatched when the user stayed signed in and the session was extended.
   * @event {null} signout - Dispatched when the user signs out. The session has ended in every tab by then.
   * @event {null} signin - Dispatched when the user wants to sign in again. Call `timer.reset()` when that worked.
   * @event {null} signin:other - Dispatched when the user wants to sign in as somebody else.
   */

  /**
   * Specify the timer from `createIdleTimer`. The dialog starts it.
   * @type {import("./idle-timer.js").IdleTimer}
   */
  export let timer;

  /**
   * Specify who was signed in, such as an email address. Shown once the
   * session has ended.
   * @type {string | undefined}
   */
  export let username = undefined;

  /** Set to `true` while the user is being signed in again */
  export let loading = false;

  /**
   * Specify the locale of the time the session ended, and of `idleTime`. By
   * default, the time has the format of the user's browser, and `idleTime` is
   * in English like the other texts.
   * @type {string | undefined}
   */
  export let locale = undefined;

  /** Specify the heading before the session ends */
  export let heading = "Are you still there?";

  /**
   * Specify the text before the session ends. `time` is the time left, such as
   * "1:59". `idleTime` is how long nothing happened, such as "30 minutes". It
   * is `undefined` when the server set the end.
   * @type {(info: { time: string; idleTime: string | undefined }) => string}
   */
  export let description = ({ time, idleTime }) =>
    idleTime
      ? `You are signed out in ${time}, because nothing happened here for ${idleTime}.`
      : `You are signed out in ${time}.`;

  /**
   * Specify a second text before the session ends, such as what becomes of
   * unsaved work.
   */
  export let note = "";

  /** Specify the text of the button that keeps the session going */
  export let stayText = "Stay signed in";

  /**
   * Specify the label of the close button, which keeps the session going too
   */
  export let closeText = "Close and stay signed in";

  /** Specify the text of the button that ends the session */
  export let signOutText = "Sign out";

  /** Specify the title of the error when the session was not extended */
  export let errorTitle = "That didn't work.";

  /** Specify the text of the error when the session was not extended */
  export let errorText = "Check your connection and try again.";

  /** Specify the heading once the session has ended */
  export let endedHeading = "Sign in again";

  /**
   * Specify the text once the session has ended. `day` is `undefined` when it
   * ended today.
   * @type {(info: { time: string; day: string | undefined }) => string}
   */
  export let endedDescription = ({ time, day }) =>
    day
      ? `You were signed out on ${day} at ${time}.`
      : `You were signed out at ${time}.`;

  /**
   * Specify a second text once the session has ended, such as what became of
   * unsaved work.
   */
  export let endedNote = "";

  /** Specify the text of the button that signs in again */
  export let signInText = "Sign in";

  /** Specify the text of the button to sign in as somebody else. Set it to an empty string to leave the button out. */
  export let otherAccountText = "Other account";

  /** Specify the description of the loading state of a button */
  export let loadingText = "Loading";

  /**
   * Specify the seconds left at which screen readers hear `announcement`.
   * They don't hear the time on the screen, which changes each second.
   * @type {ReadonlyArray<number>}
   */
  export let announceAt = [60, 30, 10];

  /**
   * Specify what screen readers hear at each of `announceAt`.
   * @type {(seconds: number) => string}
   */
  export let announcement = (seconds) =>
    `You are signed out in ${formatDuration(seconds * 1000, ["minute", "second"], { locale: "en" })}.`;

  /**
   * Specify the size of the dialog.
   * @type {"xs" | "sm" | "md" | "lg"}
   */
  export let size = "sm";

  /** Set an id for the top-level element */
  export let id = useId("session-timeout-modal");

  /**
   * Obtain a reference to the top-level HTML element.
   * @type {null | HTMLDivElement}
   * @bindable readonly
   */
  export let ref = null;

  import { createEventDispatcher, onMount, tick } from "svelte";
  import Countdown from "../Countdown/Countdown.svelte";
  import Modal from "../Modal/Modal.svelte";
  import InlineNotification from "../Notification/InlineNotification.svelte";
  import { createAnnouncerChannel } from "../utils/announcer.js";
  import { formatDuration } from "../utils/duration.js";
  import { initialFocus } from "../utils/focus.js";
  import { useId } from "../utils/id-scope.js";
  import { getDateTimeFormatter } from "../utils/intl-formatter-cache.js";
  import { getLocaleContext } from "../utils/locale-context.js";

  const localeContext = getLocaleContext();

  const dispatch = createEventDispatcher();
  const announcer = createAnnouncerChannel(() => ref);

  let mounted = false;
  /** @type {Array<ReturnType<typeof setTimeout>>} */
  let timeouts = [];
  /** @type {null | typeof $timer} */
  let shown = null;

  $: status = $timer?.status ?? "active";
  $: open = status !== "active";
  // What the dialog last said stays in it while it closes.
  $: if (status !== "active") shown = $timer;
  $: ended = shown?.status === "expired";
  $: endsAt = shown?.expiresAt ?? undefined;
  $: effectiveLocale = locale ?? $localeContext.locale;
  $: idleTime = shown?.idleFor
    ? formatDuration(shown.idleFor, ["hour", "minute", "second"], {
        locale: effectiveLocale ?? "en",
      })
    : undefined;
  $: endedText = endedDescription(formatEnd(endsAt, effectiveLocale));
  $: if (mounted) watch(timer);
  $: if (mounted) follow(status, $timer?.expiresAt);

  /**
   * @param {Date | undefined} date
   * @param {string | undefined} locale
   */
  function formatEnd(date, locale) {
    if (!date) return { time: "", day: undefined };
    const isToday = date.toDateString() === new Date().toDateString();
    return {
      time: getDateTimeFormatter(locale, {
        hour: "numeric",
        minute: "2-digit",
      }).format(date),
      day: isToday
        ? undefined
        : getDateTimeFormatter(locale ?? "en", {
            month: "long",
            day: "numeric",
          }).format(date),
    };
  }

  /**
   * The text before and after the time, which is set apart in the sentence.
   * @param {typeof description} describe
   * @param {string} time
   * @param {string | undefined} idleTime
   */
  function splitAtTime(describe, time, idleTime) {
    const text = describe({ time, idleTime });
    const at = text.indexOf(time);
    return at === -1
      ? { before: text, time: "", after: "" }
      : {
          before: text.slice(0, at),
          time,
          after: text.slice(at + time.length),
        };
  }

  function clearTimeouts() {
    for (const timeout of timeouts) clearTimeout(timeout);
    timeouts = [];
  }

  /** @type {undefined | string} */
  let followed;

  /** @type {undefined | (() => void)} */
  let release;

  /** @param {undefined | typeof timer} next */
  async function watch(next) {
    release?.();
    release = undefined;
    // Starting can change the state, which this update would miss.
    await tick();
    if (mounted && next === timer) release = next?.start();
  }

  /**
   * @param {import("./idle-timer.js").IdleStatus} status
   * @param {Date | null | undefined} end
   */
  function follow(status, end) {
    const key = `${status} ${end ? +end : ""}`;
    if (key === followed) return;
    const wasWarning = followed?.startsWith("warning") ?? false;
    followed = key;
    clearTimeouts();
    if (status === "warning" && end) {
      for (const seconds of announceAt) {
        const delay = +end - Date.now() - seconds * 1000;
        // The dialog reads its text when it opens.
        if (delay > 0) timeouts.push(setTimeout(say, delay, seconds, end));
      }
    } else if (status === "expired" && wasWarning) {
      enterEnded();
    } else {
      announcer.clear();
    }
  }

  /**
   * @param {number} seconds
   * @param {Date} end
   */
  function say(seconds, end) {
    // A hidden tab runs its timers late, when it may no longer be true.
    if ((+end - Date.now()) / 1000 > seconds - 2) {
      announcer.announce(announcement(seconds));
    }
  }

  // The dialog was open already, so `Modal` neither moves the focus nor is
  // the new heading read.
  async function enterEnded() {
    await tick();
    announcer.announce(`${endedHeading}. ${endedText}`);
    initialFocus({
      container: ref,
      fallbacks: [ref?.querySelector(".bx--modal-footer .bx--btn--primary")],
    })?.focus();
  }

  async function stay() {
    if ($timer.extending) return;
    if (await timer.extend()) dispatch("extend");
  }

  function handlePrimary() {
    if (ended) dispatch("signin");
    else stay();
  }

  function handleSecondary() {
    if (ended) {
      dispatch("signin:other");
      return;
    }
    timer.signOut();
    dispatch("signout");
  }

  /** @param {CustomEvent<{ trigger: string }>} event */
  function handleClose(event) {
    if (event.detail.trigger === "programmatic") return;
    // The timer closes the dialog, once the session goes on.
    event.preventDefault();
    if (!ended) stay();
  }

  onMount(() => {
    const disconnect = announcer.connect();
    mounted = true;
    return () => {
      mounted = false;
      release?.();
      clearTimeouts();
      disconnect();
    };
  });
</script>

<Modal
  alert
  {...$$restProps}
  class={["bx--session-timeout-modal", $$restProps.class]
    .filter(Boolean)
    .join(" ")}
  {open}
  {size}
  {id}
  bind:ref
  modalHeading={ended ? endedHeading : heading}
  iconDescription={closeText}
  hideCloseButton={ended}
  primaryButtonText={ended ? signInText : stayText}
  primaryButtonLoading={ended ? loading : (shown?.extending ?? false)}
  primaryButtonLoadingDescription={loadingText}
  secondaryButtonText={ended ? otherAccountText : signOutText}
  on:close={handleClose}
  on:click:button--primary={handlePrimary}
  on:click:button--secondary={handleSecondary}
>
  {#if ended}
    <p>
      {endedText}
      {endedNote}
    </p>
    {#if username}
      <p class:bx--session-timeout-modal__username={true}>
        <bdi>{username}</bdi>
      </p>
    {/if}
    <slot name="signIn" />
  {:else if shown}
    <p>
      <Countdown until={endsAt} warnAt={0} expiredDescription="" let:formatted>
        {@const text = splitAtTime(description, formatted, idleTime)}
        {text.before}<span
          role="timer"
          class:bx--session-timeout-modal__time={true}>{text.time}</span
        >{text.after}
      </Countdown>
    </p>
    {#if shown.error}
      <InlineNotification
        kind="error"
        role="alert"
        lowContrast
        hideCloseButton
        title={errorTitle}
        subtitle={errorText}
      />
    {/if}
    {#if note}
      <p class:bx--session-timeout-modal__note={true}>{note}</p>
    {/if}
  {/if}
</Modal>
