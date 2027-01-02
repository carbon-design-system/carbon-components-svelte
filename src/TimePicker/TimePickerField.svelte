<script>
  /**
   * Internal. The field of a `TimePicker` with `parse`: it reads the typed
   * text once the field is left, and has a list of times.
   * @restProps {input}
   */

  /**
   * The time as `HH:mm`, `""` for none.
   * @type {string}
   * @bindable writable
   */
  export let value = "";

  /**
   * The typed text isn't a time.
   * @bindable readonly
   */
  export let unread = false;

  /**
   * The text has changed and isn't read yet.
   * @bindable readonly
   */
  export let editing = false;

  /** @type {string | undefined} */
  export let locale = undefined;
  export let step = 30;
  /** @type {number | undefined} */
  export let min = undefined;
  /** @type {number | undefined} */
  export let max = undefined;
  /** @type {number | undefined} */
  export let after = undefined;
  /** @type {(minutes: number, nextDay: boolean) => string} */
  export let durationText;
  export let timesText = "Show times";
  export let labelText = "";
  /** @type {string} */
  export let id;
  /** @type {string | undefined} */
  export let name = undefined;
  /** @type {null | HTMLInputElement} */
  export let ref = null;
  /** @type {"xs" | "sm" | "md" | "xl" | undefined} */
  export let size = undefined;
  export let disabled = false;
  export let readonly = false;
  export let selectTextOnFocus = false;
  /** Blocks the form until the field has a time that can be used. */
  export let customValidity = "";
  /** @type {(blocked: boolean) => void} */
  export let onBlocked;

  import { getContext, tick } from "svelte";
  import ListBoxMenu from "../ListBox/ListBoxMenu.svelte";
  import ListBoxMenuItem from "../ListBox/ListBoxMenuItem.svelte";
  import { MENU_PAGE_STEP } from "../ListBox/list-box-utils.js";
  import {
    DATE_TIME_CONTEXT_KEY,
    MODAL_CONTEXT_KEY,
  } from "../constants/context-keys.js";
  import BuiltinTime from "../icons/Time.svelte";
  import { clampIndex } from "../utils/clamp-index.js";
  import { dismiss } from "../utils/dismiss.js";
  import { clippedBy } from "../utils/fit-align.js";
  import { formReset } from "../utils/form-reset.js";
  import { getIconContext } from "../utils/icon-context.js";
  import { isImeComposition } from "../utils/ime-composition.js";
  import { isOutsideClick } from "../utils/is-outside-click.js";
  import { getLocaleContext } from "../utils/locale-context.js";
  import { menuSide } from "../utils/menu-placement.js";
  import { moveIndex } from "../utils/move-index.js";
  import { preserveFocusSelection } from "../utils/preserve-focus-selection.js";
  import { requiredInvalid } from "../utils/required-invalid.js";
  import {
    formatTime,
    listTimes,
    minutesBetween,
    parseTime,
    toMinutes,
    toValue,
  } from "./time-text.js";

  const localeContext = getLocaleContext();

  const { Time = BuiltinTime } = getIconContext();
  const insideModal = getContext(MODAL_CONTEXT_KEY);
  // It moves the time together with the date.
  const inDateTime = !!getContext(DATE_TIME_CONTEXT_KEY);
  const NINE = 540;

  let open = false;
  let highlightedIndex = -1;
  // Moved to a row by key, so Tab takes the row as Enter does.
  let moved = false;
  /** @type {null | HTMLDivElement} */
  let fieldRef = null;
  /** @type {null | HTMLDivElement} */
  let listRef = null;
  let portal = false;
  /** @type {"top" | "bottom"} */
  let side = "bottom";

  $: effectiveLocale = locale ?? $localeContext.locale ?? "en";

  let shownLocale = locale ?? $localeContext.locale ?? "en";
  let text = textOf(value, shownLocale);
  let shownValue = value;
  let prevAfter = after;

  $: follow(after);
  $: if (value !== shownValue || effectiveLocale !== shownLocale) {
    // A text that isn't a time, or isn't read yet, stays through a change of
    // the language.
    if (value !== shownValue || (!unread && !editing)) {
      text = textOf(value, effectiveLocale);
    }
    if (value !== shownValue) unread = editing = false;
    shownValue = value;
    shownLocale = effectiveLocale;
  }

  $: times = open ? listTimes({ step, min, max, after }) : [];
  $: selected = toMinutes(value);
  $: ref?.setCustomValidity(customValidity);

  /**
   * @param {string} time
   * @param {string} language
   */
  function textOf(time, language) {
    const minutes = toMinutes(time);
    return minutes === undefined ? (time ?? "") : formatTime(minutes, language);
  }

  /**
   * Keep the duration when the start moves. When the value changes with it,
   * both come from the app, which means what it says.
   * @param {number | undefined} start
   */
  function follow(start) {
    const previous = prevAfter;
    prevAfter = start;
    const minutes = toMinutes(value);
    if (start === previous || start === undefined || previous === undefined) {
      return;
    }
    if (minutes === undefined || value !== shownValue || inDateTime) return;
    value = toValue(minutes + start - previous);
  }

  /** @param {string} next */
  function set(next) {
    value = shownValue = next;
    editing = false;
  }

  /** @param {string} next */
  function write(next) {
    text = next;
    // Before the update flushes, for whoever listens to the same event.
    if (ref) ref.value = next;
  }

  function read() {
    if (!editing) return;
    const minutes = parseTime(text, effectiveLocale);
    unread = minutes === undefined && text.trim() !== "";
    if (minutes !== undefined) write(formatTime(minutes, effectiveLocale));
    else if (!unread) write("");
    set(minutes === undefined ? "" : toValue(minutes));
  }

  function notify() {
    ref?.dispatchEvent(new Event("change", { bubbles: true }));
  }

  /** @param {number} minutes */
  function pick(minutes) {
    const next = toValue(minutes);
    const changed = next !== value || unread;
    unread = false;
    write(formatTime(minutes, effectiveLocale));
    set(next);
    close();
    if (changed) notify();
  }

  function close() {
    open = false;
    moved = false;
    highlightedIndex = -1;
  }

  /**
   * The first row at `minutes` or later.
   * @param {number} minutes
   */
  function rowAt(minutes) {
    const start = times[0] ?? 0;
    const passed = minutesBetween(start, minutes);
    return times.findIndex((time) => minutesBetween(start, time) >= passed);
  }

  async function openList() {
    if (disabled || readonly || open) return;
    read();
    portal = !!insideModal;
    side = "bottom";
    open = true;
    await tick();
    if (!listRef || !fieldRef) return;
    if (!portal) {
      if (clippedBy(listRef)) portal = true;
      else side = menuSide(fieldRef, listRef, "bottom");
      await tick();
    }
    const start = selected ?? (after === undefined ? NINE : undefined);
    highlightedIndex = start === undefined ? 0 : Math.max(0, rowAt(start));
    await tick();
    const row = /** @type {HTMLElement | undefined} */ (
      listRef?.children[highlightedIndex]
    );
    if (listRef && row) listRef.scrollTop = row.offsetTop;
  }

  function handleInput() {
    editing = true;
    moved = false;
    if (!open) return;
    const minutes = parseTime(text, effectiveLocale);
    if (minutes !== undefined) highlightedIndex = Math.max(0, rowAt(minutes));
  }

  /** @param {number} index */
  function moveTo(index) {
    highlightedIndex = index;
    moved = true;
  }

  /** @param {KeyboardEvent} event */
  function handleKeydown(event) {
    if (isImeComposition(event) || disabled || readonly) return;
    const { key } = event;
    if (key === "ArrowDown" || key === "ArrowUp") {
      if (event.ctrlKey || event.metaKey) return;
      event.preventDefault();
      const step = key === "ArrowDown" ? 1 : -1;
      if (!open) openList();
      else if (event.altKey && step === -1) close();
      else moveTo(moveIndex(highlightedIndex, step, times.length));
      return;
    }
    if (!open) return;
    if (key === "Enter") {
      event.preventDefault();
      if (moved || !editing) {
        if (highlightedIndex in times) pick(times[highlightedIndex]);
      } else {
        read();
        close();
        notify();
      }
    } else if (key === "Escape") {
      // Closes the list only, not a dialog around it.
      event.stopPropagation();
      event.preventDefault();
      close();
    } else if (key === "Tab") {
      if (moved && highlightedIndex in times) pick(times[highlightedIndex]);
      close();
    } else if (key === "Home" || key === "End") {
      event.preventDefault();
      moveTo(key === "Home" ? 0 : times.length - 1);
    } else if (key === "PageUp" || key === "PageDown") {
      event.preventDefault();
      const step = key === "PageDown" ? MENU_PAGE_STEP : -MENU_PAGE_STEP;
      moveTo(clampIndex(highlightedIndex, step, times.length));
    }
  }

  function handleFormReset() {
    if (!ref) return;
    text = ref.value;
    editing = true;
    read();
    close();
  }

  /** @param {Event} event */
  function handleOutsideClick(event) {
    if (isOutsideClick(event, [fieldRef, listRef])) close();
  }

  $: menuId = `menu-${id}`;
  $: highlightedId =
    open && highlightedIndex in times
      ? `${id}-${times[highlightedIndex]}`
      : undefined;
</script>

<div
  bind:this={fieldRef}
  class:bx--time-picker__combobox={true}
  class:bx--list-box--xs={size === "xs"}
  class:bx--list-box--sm={size === "sm"}
  class:bx--list-box--xl={size === "xl"}
  class:bx--list-box--expanded={open}
  class:bx--list-box--up={open && side === "top"}
  use:dismiss={{ enabled: open, type: "click", handler: handleOutsideClick }}
>
  {#if name}
    <input type="hidden" {name} {value} {disabled} form={$$restProps.form} />
  {/if}
  <input
    bind:this={ref}
    use:preserveFocusSelection={selectTextOnFocus && !disabled}
    use:formReset={handleFormReset}
    use:requiredInvalid={{ onChange: onBlocked, custom: true }}
    bind:value={text}
    type="text"
    role="combobox"
    autocomplete="off"
    aria-autocomplete="none"
    aria-haspopup="listbox"
    aria-expanded={open ? "true" : "false"}
    aria-controls={open ? menuId : undefined}
    aria-activedescendant={highlightedId}
    {id}
    {disabled}
    readonly={readonly || undefined}
    {...$$restProps}
    on:input={handleInput}
    on:input
    on:change={read}
    on:change
    on:keydown
    on:keydown={handleKeydown}
    on:keyup
    on:focus
    on:blur
    on:paste
  />
  <button
    type="button"
    tabindex="-1"
    aria-label={timesText}
    aria-expanded={open ? "true" : "false"}
    disabled={disabled || readonly}
    class:bx--time-picker__times={true}
    on:mousedown|preventDefault
    on:click={() => {
      ref?.focus();
      if (open) close();
      else openList();
    }}
  >
    <Time />
  </button>
  {#if open}
    <ListBoxMenu
      class="bx--time-picker__menu"
      aria-label={labelText || timesText}
      {id}
      {portal}
      {open}
      portalHostClass="bx--list-box--expanded"
      anchor={fieldRef}
      {highlightedId}
      bind:ref={listRef}
    >
      {#each times as time (time)}
        <ListBoxMenuItem
          id="{id}-{time}"
          active={time === selected}
          on:mousedown={(event) => event.preventDefault()}
          on:click={() => pick(time)}
        >
          <bdi>{formatTime(time, effectiveLocale)}</bdi>
          {#if after !== undefined}
            <span class:bx--time-picker__duration={true}>
              <bdi>{durationText(minutesBetween(after, time), false)}</bdi>
            </span>
          {/if}
        </ListBoxMenuItem>
      {/each}
    </ListBoxMenu>
  {/if}
</div>
