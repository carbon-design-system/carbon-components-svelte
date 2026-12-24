<script>
  /**
   * A question in the answer of an assistant, before it changes something.
   * Once it is answered, one line stays that says what came of it.
   *
   * @restProps {div}
   * @event {{ remember: boolean }} allow - The user allowed it. `status` is `"working"` then; set it to `"done"` when the work is finished.
   * @event {null} deny
   * @event {null} undo - The user pressed the `undoText` button.
   * @slot {{}} - What changes, how much it touches and what follows from it.
   */

  /**
   * Specify the state of the question. `"working"`, `"done"`, `"denied"` and
   * `"expired"` show one line in its place.
   * @type {"pending" | "working" | "done" | "denied" | "expired"}
   * @bindable writable
   */
  export let status = "pending";

  /** Specify the question, such as "Raise the memory limit of granite-inference?" */
  export let titleText = "";

  /** Specify the button that allows it. Name the action, such as "Raise the limit". */
  export let allowText = "Allow";

  /** Specify the button that says no */
  export let denyText = "Don't allow";

  /** Set to `true` for what can't be undone */
  export let danger = false;

  /**
   * When set, the user must type this exact phrase before the `allowText`
   * button works, such as the name of what gets deleted.
   * @type {string | undefined}
   */
  export let confirmationPhrase = undefined;

  /**
   * Specify the label of the field for the phrase.
   * @type {(phrase: string) => string}
   */
  export let confirmationLabel = (phrase) => `Type ${phrase} to confirm`;

  /**
   * Specify the label of a checkbox that allows the same in the future, such
   * as "Don't ask again for limits in watsonx-prod today". Has no effect
   * with `danger`.
   */
  export let rememberText = "";

  /** Specify the line while `status` is `"working"` */
  export let workingText = "Working";

  /**
   * Specify the line once `status` is `"done"`: what changed, who allowed it
   * and when.
   */
  export let resultText = "Allowed";

  /** Specify the line once `status` is `"denied"` */
  export let deniedText = "You said no. Nothing changed.";

  /** Specify the line once `status` is `"expired"` */
  export let expiredText = "No answer came in time. Nothing changed.";

  /** Specify the button after `resultText` that takes the change back. Unset, there is none. */
  export let undoText = "";

  /** Set an id for the element */
  export let id = useId("chat-approval");

  import { createEventDispatcher, onMount, tick } from "svelte";
  import Button from "../Button/Button.svelte";
  import Checkbox from "../Checkbox/Checkbox.svelte";
  import ConfirmationPhrase from "../ConfirmModal/ConfirmationPhrase.svelte";
  import Loading from "../Loading/Loading.svelte";
  import BuiltinCheckmark from "../icons/Checkmark.svelte";
  import BuiltinCloseOutline from "../icons/CloseOutline.svelte";
  import BuiltinTime from "../icons/Time.svelte";
  import BuiltinWarningAltFilled from "../icons/WarningAltFilled.svelte";
  import { createAnnouncerChannel } from "../utils/announcer.js";
  import { getIconContext } from "../utils/icon-context.js";
  import { useId } from "../utils/id-scope.js";

  const {
    Checkmark = BuiltinCheckmark,
    CloseOutline = BuiltinCloseOutline,
    Time = BuiltinTime,
    WarningAltFilled = BuiltinWarningAltFilled,
  } = getIconContext();
  const dispatch = createEventDispatcher();

  // A press this soon was meant for what stood here before.
  const GUARD_MS = 500;

  /** @type {null | HTMLDivElement} */
  let element = null;
  /** @type {null | HTMLDivElement} */
  let partRef = null;
  let phraseValue = "";
  let phraseTyped = false;
  let remember = false;
  let shownAt = Number.POSITIVE_INFINITY;
  /** Safari doesn't focus a button that is clicked. */
  let pressed = false;
  let mounted = false;

  const channel = createAnnouncerChannel(() => element);

  $: isPending = status === "pending";
  $: line =
    status === "working"
      ? workingText
      : status === "denied"
        ? deniedText
        : status === "expired"
          ? expiredText
          : resultText;

  $: if (mounted && isPending) reset();

  function reset() {
    phraseValue = "";
    remember = false;
    shownAt = performance.now();
  }

  // The pressed button goes away, so the focus goes to what takes its place.
  function keepFocus() {
    if (!pressed && !element?.contains(document.activeElement)) return;
    tick().then(() => {
      if (!element?.contains(document.activeElement)) partRef?.focus();
    });
  }
  $: if (mounted) {
    void [isPending, undoText];
    keepFocus();
  }

  // A ChatLog reads what is new in it, and a question that was answered
  // before the page opened is not new.
  let quiet = status !== "pending";
  /** @param {string} text */
  function say(text) {
    if (!quiet && !element?.closest("[role=log], [aria-live]")) {
      channel.announce(text);
    }
    quiet = false;
  }
  $: if (mounted) say(isPending ? titleText : line);

  /** @param {() => void} act */
  function press(act) {
    pressed = true;
    act();
    tick().then(() => {
      pressed = false;
    });
  }

  /** @param {() => void} act */
  function answer(act) {
    if (performance.now() - shownAt >= GUARD_MS) press(act);
  }

  // The status is set first, so a handler can set another one.
  function allow() {
    const detail = { remember: remember && !danger && rememberText !== "" };
    status = "working";
    dispatch("allow", detail);
  }

  function deny() {
    status = "denied";
    dispatch("deny");
  }

  onMount(() => {
    mounted = true;
    return channel.connect();
  });
</script>

<div {...$$restProps} {id} class:bx--chat-approval={true} bind:this={element}>
  {#if isPending}
    <div
      bind:this={partRef}
      role="group"
      tabindex="-1"
      aria-labelledby="{id}-title"
      class:bx--chat-approval__question={true}
      class:bx--chat-approval__question--danger={danger}
    >
      <div class:bx--chat-approval__title={true}>
        {#if danger}
          <WarningAltFilled class="bx--chat-approval__warning" />
        {/if}
        <span id="{id}-title" dir="auto">{titleText}</span>
      </div>
      <slot />
      {#if confirmationPhrase !== undefined}
        <ConfirmationPhrase
          id="{id}-phrase"
          phrase={confirmationPhrase}
          labelText={confirmationLabel(confirmationPhrase)}
          bind:value={phraseValue}
          bind:matches={phraseTyped}
        />
      {/if}
      {#if rememberText && !danger}
        <Checkbox labelText={rememberText} bind:checked={remember} />
      {/if}
      <div class:bx--chat-approval__buttons={true}>
        <Button
          size="small"
          kind={danger ? "danger" : "primary"}
          disabled={confirmationPhrase !== undefined && !phraseTyped}
          on:click={() => answer(allow)}>{allowText}</Button
        >
        <Button size="small" kind="tertiary" on:click={() => answer(deny)}
          >{denyText}</Button
        >
      </div>
    </div>
  {:else}
    <div bind:this={partRef} tabindex="-1" class:bx--chat-approval__line={true}>
      <span class:bx--chat-approval__icon={true}>
        {#if status === "working"}
          <Loading small withOverlay={false} decorative />
        {:else if status === "denied"}
          <CloseOutline />
        {:else if status === "expired"}
          <Time />
        {:else}
          <Checkmark />
        {/if}
      </span>
      <span>
        <span dir="auto">{line}</span>
        {#if status === "done" && undoText}
          <button
            type="button"
            class:bx--chat-approval__undo={true}
            on:click={() => press(() => dispatch("undo"))}>{undoText}</button
          >
        {/if}
      </span>
    </div>
  {/if}
</div>
