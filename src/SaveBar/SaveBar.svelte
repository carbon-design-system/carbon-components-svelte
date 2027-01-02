<script>
  /**
   * @event {null} discard - Cancelable. Dispatched before the changes are discarded. Cancel it to ask first.
   * @restProps {div}
   */

  /**
   * Specify the form, from `createForm()`.
   * @type {import("../Form/create-form.js").FormStore<any> | undefined}
   */
  export let form = undefined;

  /**
   * Specify the label of each field by its name, for the list of changes.
   * @type {Record<string, string>}
   */
  export let labels = {};

  /**
   * Return a value as people read it, such as "90 days". Return `undefined`
   * for the default text, and `null` to show only the name of the field, as
   * for a password.
   * @type {((value: any, name: string) => string | null | undefined) | undefined}
   */
  export let formatValue = undefined;

  /**
   * Set to `true` to show the list of changes
   * @bindable writable
   */
  export let open = false;

  /**
   * Specify an element, or a function returning one, to focus after the
   * changes are saved or discarded with a button of the bar. By default,
   * focus goes back to the field it came from, else to the first heading in
   * `main`.
   * @type {HTMLElement | (() => HTMLElement | null) | null}
   */
  export let returnFocusTo = null;

  /**
   * Specify the locale of the count, and of numbers and lists in the changes
   * @type {string | undefined}
   */
  export let locale = undefined;

  /**
   * Return the text for the number of changes.
   * `locale` is the one of this component or of `setLocaleContext`.
   * @type {(count: number, locale?: string) => string}
   */
  export let countText = (count, locale) =>
    `${count.toLocaleString(locale)} ${count === 1 ? "change" : "changes"} not saved`;

  /** Specify the text of the save button */
  export let saveText = "Save";

  /** Specify what a screen reader says while the changes are saved */
  export let savingText = "Saving";

  /** Specify the text of the discard button */
  export let discardText = "Discard";

  /** Specify the text shown for a moment after the changes are saved */
  export let savedText = "Saved";

  /**
   * Return the text shown when saving failed. It gets what `submit` threw.
   * @type {(error: any) => string}
   */
  export let failedText = () => "Not saved. Something went wrong.";

  /** Specify the text of the save button after saving failed */
  export let retryText = "Try again";

  /** Specify the text of the button that undoes one change */
  export let undoText = "Undo";

  /**
   * Return the name of an undo button for screen readers. It has to include
   * `undoText`.
   * @type {(label: string) => string}
   */
  export let undoDescription = (label) => `${undoText} ${label}`;

  /** Specify the label of the list of changes */
  export let changesLabel = "Changes";

  /** Specify the text for a value of `true` in the list of changes */
  export let onText = "On";

  /** Specify the text for a value of `false` in the list of changes */
  export let offText = "Off";

  /** Specify the text for an empty value in the list of changes */
  export let emptyText = "empty";

  /** Set an id for the bar */
  export let id = useId("save-bar");

  import { createEventDispatcher, onMount, tick } from "svelte";
  import { readable } from "svelte/store";
  import Button from "../Button/Button.svelte";
  import ValueChange from "../ValueChange/ValueChange.svelte";
  import { SELECTION_ANNOUNCE_DELAY_MS } from "../constants/timing.js";
  import BuiltinChevronUp from "../icons/ChevronUp.svelte";
  import { createAnnouncerChannel } from "../utils/announcer.js";
  import {
    focusClosed,
    focusIsFree,
    focusQuietly,
    opensKeyboard,
  } from "../utils/focus.js";
  import { getIconContext } from "../utils/icon-context.js";
  import { createIdScope, useId } from "../utils/id-scope.js";
  import { getLocaleContext } from "../utils/locale-context.js";
  import { clearFocus, keepFocusClear } from "./clear-focus.js";
  import { formatChangeValue } from "./format-change.js";

  const localeContext = getLocaleContext();

  /** How long "Saved" shows. */
  const SAVED_MS = 6000;

  createIdScope(id);

  const { ChevronUp = BuiltinChevronUp } = getIconContext();
  const dispatch = createEventDispatcher();
  const noChanges = readable(
    /** @type {import("../Form/create-form.js").FormChange[]} */ ([]),
  );
  const idle = readable(
    /** @type {import("../Form/create-form.js").FormStatus} */ ("idle"),
  );
  const noError = readable(/** @type {unknown} */ (undefined));

  /** @type {null | HTMLDivElement} */
  let ref = null;
  /** @type {null | HTMLButtonElement} */
  let countRef = null;
  let hasSaved = false;
  let hasFailed = false;
  let hovered = false;
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let savedTimer;

  $: changes = form?.changes ?? noChanges;
  $: status = form?.status ?? idle;
  $: submitError = form?.submitError ?? noError;
  $: count = $changes.length;
  $: sending = $status === "sending" || $status === "slow";

  const channel = createAnnouncerChannel(() => ref);
  /** @type {number | undefined} */
  let prevCount;
  /** @type {import("../Form/create-form.js").FormStatus | undefined} */
  let prevStatus;
  /** @type {import("../Form/create-form.js").FormChange[] | undefined} */
  let prevChanges;

  // Say the count once typing settles, not on the first render.
  $: if (count !== prevCount) {
    const isFirst = prevCount === undefined;
    prevCount = count;
    if (isFirst) {
      // `open` can be set before there is a change.
    } else if (count === 0) {
      channel.clear();
      open = false;
    } else {
      channel.announce(countText(count, effectiveLocale), {
        debounce: SELECTION_ANNOUNCE_DELAY_MS,
      });
    }
  }
  // What failed is no news once the user goes on.
  $: if ($changes !== prevChanges) {
    prevChanges = $changes;
    hasFailed = false;
  }
  $: if ($status !== prevStatus) {
    const isFirst = prevStatus === undefined;
    prevStatus = $status;
    hasSaved = $status === "sent" && !isFirst;
    hasFailed = $status === "failed";
    if (hasSaved) {
      channel.announce(savedText);
      hideSavedLater();
    }
    if (hasFailed) {
      open = false;
      channel.announce(failedText($submitError));
    }
  }

  $: hasActions = count > 0 || hasFailed;
  $: visible = hasActions || hasSaved;
  $: effectiveLocale = locale ?? $localeContext.locale;
  $: rows = open
    ? $changes.map(({ name, saved, value }) => {
        /** @param {unknown} given */
        const write = (given) => {
          const text = formatValue?.(given, name);
          return text === undefined
            ? formatChangeValue(given, {
                locale: effectiveLocale,
                onText,
                offText,
                emptyText,
              })
            : text;
        };
        return {
          name,
          label: labels[name] ?? name,
          from: write(saved),
          to: write(value),
        };
      })
    : [];

  // A bar that appears can cover the field that made it appear.
  $: if (visible && ref) tick().then(() => ref && clearFocus(ref));

  /**
   * Where focus came from before it entered the bar.
   * @type {null | HTMLElement}
   */
  let returnTarget = null;
  let touched = false;

  function focusTarget() {
    const preferred =
      typeof returnFocusTo === "function" ? returnFocusTo() : returnFocusTo;
    if (preferred?.isConnected) return preferred;
    if (returnTarget?.isConnected && !(touched && opensKeyboard(returnTarget)))
      return returnTarget;

    const heading = document.querySelector("main :is(h1, h2, h3, h4, h5, h6)");
    if (!(heading instanceof HTMLElement)) return null;
    if (!heading.hasAttribute("tabindex")) heading.tabIndex = -1;
    return heading;
  }

  let hadActions = false;

  // Only when the buttons go with the focus on one of them: a user who saves
  // with Enter stays in the field.
  /** @param {boolean} next */
  function trackFocus(next) {
    if (hadActions && !next && ref?.contains(document.activeElement)) {
      tick().then(() => {
        const target = focusIsFree(ref) ? focusTarget() : null;
        if (target) focusClosed(target, { preventScroll: true });
      });
    }
    hadActions = next;
  }
  $: trackFocus(hasActions);

  /** @param {FocusEvent} event */
  function handleFocusIn(event) {
    const from = event.relatedTarget;
    if (from instanceof HTMLElement && !ref?.contains(from))
      returnTarget = from;
  }

  function hideSavedLater() {
    clearTimeout(savedTimer);
    savedTimer = setTimeout(() => {
      if (!hovered && !ref?.contains(document.activeElement)) hasSaved = false;
    }, SAVED_MS);
  }

  /** @param {KeyboardEvent} event */
  function handleKeydown(event) {
    touched = false;
    if (event.key !== "Escape" || !open) return;
    event.stopPropagation();
    open = false;
    countRef?.focus();
  }

  // In a `<form>`, the buttons submit and reset it, so the page's own
  // handlers run.
  /** @param {MouseEvent} event */
  function isInForm({ currentTarget }) {
    return currentTarget instanceof HTMLButtonElement && !!currentTarget.form;
  }

  /** @param {MouseEvent} event */
  function save(event) {
    if (!isInForm(event)) form?.submit();
  }

  /** @param {MouseEvent} event */
  function discard(event) {
    if (!dispatch("discard", null, { cancelable: true }))
      event.preventDefault();
    else if (!isInForm(event)) form?.reset();
  }

  /**
   * @param {string} name
   * @param {number} index
   */
  async function undo(name, index) {
    form?.undo(name);
    await tick();
    const buttons = ref?.querySelectorAll("li button") ?? [];
    const next = buttons[Math.min(index, buttons.length - 1)];
    if (next instanceof HTMLElement) focusQuietly(next);
  }

  onMount(() => {
    const disconnect = channel.connect();
    return () => {
      clearTimeout(savedTimer);
      disconnect();
    };
  });
</script>

<div
  {id}
  role="region"
  aria-labelledby={$$restProps["aria-label"] ? undefined : `${id}-summary`}
  {...$$restProps}
  bind:this={ref}
  use:keepFocusClear
  inert={visible ? undefined : true}
  class={["bx--save-bar", !visible && "bx--save-bar--hidden", $$restProps.class]
    .filter(Boolean)
    .join(" ")}
  on:focusin={handleFocusIn}
  on:focusout={hideSavedLater}
  on:keydown={handleKeydown}
  on:pointerdown={({ pointerType }) => (touched = pointerType === "touch")}
  on:pointerenter={({ pointerType }) => (hovered = pointerType !== "touch")}
  on:pointerleave={() => {
    hovered = false;
    hideSavedLater();
  }}
>
  <div class:bx--save-bar__content={true}>
    {#if open && count > 0}
      <ul
        id="{id}-changes"
        aria-label={changesLabel}
        class:bx--save-bar__changes={true}
      >
        {#each rows as { name, label, from, to }, index (name)}
          <li class:bx--save-bar__change={true}>
            <span class:bx--save-bar__name={true}>{label}</span>
            {#if from !== null && to !== null}
              <ValueChange {from} {to} />
            {/if}
            <Button
              kind="ghost"
              size="small"
              aria-label={undoDescription(label)}
              disabled={sending}
              on:click={() => undo(name, index)}>{undoText}</Button
            >
          </li>
        {/each}
      </ul>
    {/if}
    <div class:bx--save-bar__row={true}>
      <div id="{id}-summary" class:bx--save-bar__summary={true}>
        {#if hasFailed}
          <span dir="auto" class:bx--save-bar__failed={true}
            >{failedText($submitError)}</span
          >
        {:else if count > 0}
          <button
            bind:this={countRef}
            type="button"
            aria-expanded={open}
            aria-controls={open ? `${id}-changes` : undefined}
            class:bx--save-bar__count={true}
            on:click={() => (open = !open)}
          >
            <span dir="auto">{countText(count, effectiveLocale)}</span>
            <ChevronUp />
          </button>
        {:else if hasSaved}
          <span dir="auto">{savedText}</span>
        {/if}
      </div>
      <div
        class:bx--save-bar__actions={true}
        class:bx--save-bar__actions--hidden={!hasActions}
      >
        <Button
          type="reset"
          kind="secondary"
          disabled={sending}
          on:click={discard}>{discardText}</Button
        >
        <Button
          type="submit"
          loading={sending}
          loadingDescription={savingText}
          on:click={save}>{hasFailed ? retryText : saveText}</Button
        >
      </div>
    </div>
  </div>
</div>
