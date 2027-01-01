<script>
  /**
   * @template [Item=any]
   * @restProps {fieldset}
   * @event {{ item: Item; index: number }} add - Cancelable. Dispatched before an entry is added.
   * @event {{ item: Item; index: number }} remove - Cancelable. Dispatched before an entry is removed. Cancel it to keep the entry, such as to ask first.
   * @slot {{ item: Item; index: number }} - The fields of one entry. Bind them to your own array: `bind:value={people[index].name}`.
   * @slot {{}} empty - Shown while there are no entries.
   */

  /**
   * Specify the entries. Adding and removing one replaces the array.
   * @type {ReadonlyArray<Item>}
   * @bindable writable
   */
  export let items = [];

  /** Specify what one entry is, such as "person". The default texts use it. */
  export let itemName = "item";

  /**
   * Return a new entry.
   * @type {(index: number) => Item}
   */
  export let createItem = () => /** @type {any} */ ({});

  /**
   * Return the name of an entry, such as the name of the person. Without one,
   * an entry is called by its number: "Person 2".
   * @type {((item: Item, index: number) => string | undefined) | undefined}
   */
  export let nameOf = undefined;

  /**
   * Specify the layout. In a `"row"`, the fields of an entry are side by side,
   * with their labels above the first entry only. Use it for up to three
   * short fields. A row under 26rem wide has one column.
   * @type {"stack" | "row"}
   */
  export let layout = "stack";

  /**
   * Specify the columns of a `"row"`, like the `columns` of `FormRow`: a
   * number in the list is a share of the row, and a string any CSS width. By
   * default, up to six fields have the same width.
   * @type {number | ReadonlyArray<number | string> | undefined}
   */
  export let columns = undefined;

  /**
   * Set to `true` to let the user close each entry to one line. It has no
   * effect on a `"row"`. All entries are closed at the start, except an only
   * one and one with errors.
   */
  export let collapsible = false;

  /**
   * Return what to show after the name of a closed entry, such as an email.
   * @type {((item: Item, index: number) => string | undefined) | undefined}
   */
  export let detailOf = undefined;

  /**
   * Return the number of errors in an entry. With `collapsible`, it shows after
   * the name, and an entry opens when it gets its first error.
   * @type {((item: Item, index: number) => number) | undefined}
   */
  export let errorCountOf = undefined;

  /** Specify the smallest number of entries. At it, none can be removed. */
  export let min = 0;

  /** Specify the largest number of entries. At it, none can be added. */
  export let max = Number.POSITIVE_INFINITY;

  /** Specify the legend text */
  export let legendText = "";

  /** Specify the helper text */
  export let helperText = "";

  /** Set to `true` to indicate an invalid state */
  export let invalid = false;

  /** Specify the invalid state text */
  export let invalidText = "";

  /** Set to `true` to disable the fields and the buttons */
  export let disabled = false;

  /**
   * Set to `true` if the user can't add or remove entries. Make the fields
   * `readonly` too.
   */
  export let readonly = false;

  /**
   * Return what to call an entry that has no name.
   * @type {(itemName: string, number: number) => string}
   */
  export let itemText = (itemName, number) => `${itemName} ${number}`;

  /**
   * Return the text of the add button.
   * @type {(itemName: string, count: number) => string}
   */
  export let addText = (itemName, count) =>
    count === 0 ? `Add ${itemName}` : `Add another ${itemName}`;

  /**
   * Return the label of a remove button.
   * @type {(name: string) => string}
   */
  export let removeText = (name) => `Remove ${name}`;

  /**
   * Return the text shown in the place of a removed entry.
   * @type {(name: string) => string}
   */
  export let removedText = (name) => `${name} removed`;

  /** Specify the text of the undo button */
  export let undoText = "Undo";

  /**
   * Return what a screen reader says when an entry is added.
   * @type {(name: string) => string}
   */
  export let addedText = (name) => `${name} added`;

  /**
   * Return the text for the number of errors in an entry.
   * @type {(count: number) => string}
   */
  export let errorCountText = (count) =>
    `${count} ${count === 1 ? "error" : "errors"}`;

  /**
   * Return the text shown when there are `min` entries.
   * @type {(min: number) => string}
   */
  export let minText = (min) => `At least ${min} required.`;

  /**
   * Return the text shown in the place of the add button at `max` entries.
   * @type {(max: number) => string}
   */
  export let maxText = (max) => `That is the maximum of ${max}.`;

  /** Set an id for the fieldset */
  export let id = useId("field-repeater");

  import { createEventDispatcher, onMount, tick } from "svelte";
  import Button from "../Button/Button.svelte";
  import FormGroup from "../FormGroup/FormGroup.svelte";
  import FormHelperText from "../FormHelperText/FormHelperText.svelte";
  import FormRow from "../FormRow/FormRow.svelte";
  import BuiltinAdd from "../icons/Add.svelte";
  import BuiltinChevronRight from "../icons/ChevronRight.svelte";
  import BuiltinTrashCan from "../icons/TrashCan.svelte";
  import BuiltinWarningFilled from "../icons/WarningFilled.svelte";
  import { joinDescribedBy } from "../utils/field-status.js";
  import { fieldsetDisabled } from "../utils/fieldset-disabled.js";
  import { focusQuietly } from "../utils/focus.js";
  import { getIconContext } from "../utils/icon-context.js";
  import { createIdScope, useId } from "../utils/id-scope.js";
  import { messageSpace } from "../utils/message-space.js";
  import { selectorTabbable } from "../utils/trap-focus.js";
  import { createEntryKeys } from "./entry-keys.js";
  import { createEntryStates } from "./entry-states.js";

  createIdScope(id);

  const {
    Add = BuiltinAdd,
    ChevronRight = BuiltinChevronRight,
    TrashCan = BuiltinTrashCan,
    WarningFilled = BuiltinWarningFilled,
  } = getIconContext();
  const dispatch = createEventDispatcher();
  const entryKeys = createEntryKeys();
  const entryStates = createEntryStates();
  const BUTTON_COLUMN = "2.5rem";

  /** @type {null | HTMLDivElement} */
  let ref = null;
  /**
   * The last removed entry, until the next change or submit.
   * @type {null | { item: Item; index: number; text: string; state: import("./entry-states.js").EntryState | undefined }}
   */
  let removed = null;
  let statusText = "";
  let inDisabledFieldset = disabled;

  $: count = items.length;
  $: if (readonly) removed = null;
  $: keys = entryKeys.sync(count);
  $: closes = collapsible && layout === "stack";
  $: errorSource = {
    get counts() {
      return items.map((item, index) => errorCountOf?.(item, index) ?? 0);
    },
  };
  $: errorCounts = errorSource.counts;
  $: states = closes ? entryStates.sync(keys, errorCounts) : undefined;
  $: undoIndex = removed ? Math.min(removed.index, count) : -1;
  $: atMin = !readonly && min > 0 && count <= min;
  $: atMax = !readonly && count >= max;
  $: rowColumns =
    columns === undefined
      ? undefined
      : [
          ...(typeof columns === "number"
            ? Array.from({ length: columns }, () => 1)
            : columns),
          BUTTON_COLUMN,
        ];

  /**
   * Svelte 5 doesn't run a `$:` statement again for a store that only
   * `errorCountOf` reads, but it tracks the getters of an action's argument.
   * @type {import("svelte/action").Action<HTMLElement, typeof errorSource>}
   */
  function watchGetters() {
    return { update: ({ counts }) => (errorCounts = counts) };
  }

  /** @param {string} text */
  function capitalize(text) {
    return text.charAt(0).toLocaleUpperCase() + text.slice(1);
  }

  /**
   * @param {Item} item
   * @param {number} index
   */
  function titleOf(item, index) {
    return nameOf?.(item, index) || capitalize(itemText(itemName, index + 1));
  }

  /**
   * Not the ones of a repeater in an entry.
   * @param {"entry" | "undo"} kind
   */
  function childrenOf(kind) {
    return Array.from(ref?.children ?? []).filter(
      (child) => child.getAttribute("data-field-repeater") === kind,
    );
  }

  /** @param {number} index */
  function focusEntry(index) {
    const entry = childrenOf("entry")[index];
    const target =
      entry
        ?.querySelector(".bx--field-repeater__fields")
        ?.querySelector(selectorTabbable) ?? entry?.querySelector("button");
    if (target instanceof HTMLElement) focusQuietly(target);
  }

  /** @param {number} index */
  function focusHeader(index) {
    const header = childrenOf("entry")[index]?.querySelector('[role="button"]');
    if (header instanceof HTMLElement) focusQuietly(header);
  }

  /**
   * @param {string} key
   * @param {boolean} open
   */
  function setOpen(key, open) {
    states = entryStates.set(key, open);
  }

  /**
   * @param {KeyboardEvent} event
   * @param {string} key
   * @param {boolean} open
   */
  function handleKeydown(event, key, open) {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    if (!event.repeat) setOpen(key, open);
  }

  /**
   * The search of the browser, or a link to an error, found a closed field.
   * It takes the focus at once, so it has to show before the next flush.
   * @param {Event} event
   * @param {string} key
   */
  function reveal({ currentTarget }, key) {
    // The event can come from a closed entry of a repeater in this one.
    if (!closes || !(currentTarget instanceof HTMLElement)) return;
    currentTarget.removeAttribute("hidden");
    setOpen(key, true);
  }

  async function add() {
    const index = count;
    const item = createItem(index);
    if (!dispatch("add", { item, index }, { cancelable: true })) return;
    removed = null;
    entryStates.set(entryKeys.insert(index), true);
    items = [...items, item];
    statusText = [
      addedText(titleOf(item, index)),
      index + 1 >= max && maxText(max),
    ]
      .filter(Boolean)
      .join(". ");
    await tick();
    focusEntry(index);
  }

  /** @param {number} index */
  async function remove(index) {
    const item = items[index];
    if (!dispatch("remove", { item, index }, { cancelable: true })) return;
    const text = removedText(titleOf(item, index));
    removed = { item, index, text, state: entryStates.get(keys[index]) };
    entryKeys.remove(index);
    items = items.filter((_, i) => i !== index);
    statusText = text;
    await tick();
    const button = childrenOf("undo")[0]?.querySelector("button");
    if (button instanceof HTMLElement) focusQuietly(button);
  }

  async function undo() {
    if (!removed) return;
    const { item, state } = removed;
    const index = undoIndex;
    removed = null;
    const key = entryKeys.insert(index);
    if (state) entryStates.set(key, state.open, state.errors);
    items = [...items.slice(0, index), item, ...items.slice(index)];
    statusText = "";
    await tick();
    if (closes) focusHeader(index);
    else focusEntry(index);
  }

  onMount(() => {
    const form = ref?.closest("form");
    const forget = () => (removed = null);
    form?.addEventListener("submit", forget);
    form?.addEventListener("reset", forget);
    return () => {
      form?.removeEventListener("submit", forget);
      form?.removeEventListener("reset", forget);
    };
  });
</script>

<FormGroup
  {id}
  {legendText}
  {disabled}
  {invalid}
  message={invalid && invalidText !== ""}
  messageText={invalidText}
  {...$$restProps}
  class={["bx--field-repeater", $$restProps.class].filter(Boolean).join(" ")}
  aria-describedby={joinDescribedBy(
    atMin || atMax ? `${id}-limit` : undefined,
    $$restProps["aria-describedby"],
  )}
>
  {#if helperText}
    <FormHelperText>{helperText}</FormHelperText>
  {/if}
  <div
    bind:this={ref}
    use:fieldsetDisabled={(value) => (inDisabledFieldset = value)}
    use:watchGetters={errorSource}
    class:bx--field-repeater__list={true}
    class:bx--field-repeater__list--stack={layout === "stack" &&
      (count > 0 || removed)}
    class:bx--field-repeater__list--collapsible={closes}
  >
    {#each keys as key, index (key)}
      {@const name = nameOf?.(items[index], index)}
      {@const fallback = itemText(itemName, index + 1)}
      {@const title = name || capitalize(fallback)}
      {@const removeLabel = removeText(name || fallback)}
      {@const state = states?.get(key)}
      {@const detail = detailOf?.(items[index], index)}
      {#if removed && undoIndex === index}
        <div data-field-repeater="undo" class:bx--field-repeater__undo={true}>
          <span>{removed.text}</span>
          <Button kind="ghost" size="field" on:click={undo}>{undoText}</Button>
        </div>
      {/if}
      <div
        role="group"
        aria-label={layout === "row" ? title : undefined}
        aria-labelledby={layout === "row" ? undefined : `${id}-${key}-title`}
        data-field-repeater="entry"
        class:bx--field-repeater__entry={true}
        class:bx--field-repeater__entry--first={index === 0}
      >
        {#if layout === "row"}
          <FormRow columns={rowColumns} class="bx--field-repeater__fields">
            <slot item={items[index]} {index} />
            <div class:bx--field-repeater__remove={true}>
              {#if !readonly}
                <Button
                  kind="ghost"
                  size="field"
                  icon={TrashCan}
                  iconDescription={removeLabel}
                  tooltipPosition="left"
                  disabled={inDisabledFieldset || atMin}
                  on:click={() => remove(index)}
                />
              {/if}
            </div>
          </FormRow>
        {:else}
          <div class:bx--field-repeater__header={true}>
            {#if state}
              <!-- Not a button: a disabled fieldset would disable it, and nobody could read the entry. -->
              <div
                role="button"
                tabindex="0"
                aria-expanded={state.open}
                aria-controls="{id}-{key}-fields"
                class:bx--field-repeater__toggle={true}
                on:click={() => setOpen(key, !state.open)}
                on:keydown={(event) => handleKeydown(event, key, !state.open)}
              >
                <ChevronRight class="bx--field-repeater__chevron" />
                <span
                  id="{id}-{key}-title"
                  class:bx--field-repeater__title={true}>{title}</span
                >
                {#if state.errors > 0}
                  <span class:bx--field-repeater__errors={true}
                    ><WarningFilled /><span dir="auto"
                      >{errorCountText(state.errors)}</span
                    ></span
                  >
                {:else if !state.open && detail}
                  <span dir="auto" class:bx--field-repeater__detail={true}
                    >{detail}</span
                  >
                {/if}
              </div>
            {:else}
              <span id="{id}-{key}-title" class:bx--field-repeater__title={true}
                >{title}</span
              >
            {/if}
            {#if !readonly}
              <Button
                kind="ghost"
                size="field"
                icon={TrashCan}
                iconDescription={removeLabel}
                tooltipPosition="left"
                disabled={inDisabledFieldset || atMin}
                on:click={() => remove(index)}
              />
            {/if}
          </div>
          <div
            id={state ? `${id}-${key}-fields` : undefined}
            hidden={state && !state.open ? "until-found" : undefined}
            use:messageSpace
            class:bx--field-repeater__fields={true}
            on:beforematch={(event) => reveal(event, key)}
          >
            <slot item={items[index]} {index} />
          </div>
        {/if}
      </div>
    {/each}
    {#if removed && undoIndex === count}
      <div data-field-repeater="undo" class:bx--field-repeater__undo={true}>
        <span>{removed.text}</span>
        <Button kind="ghost" size="field" on:click={undo}>{undoText}</Button>
      </div>
    {/if}
  </div>
  {#if count === 0 && !removed && $$slots.empty}
    <div class:bx--field-repeater__empty={true}><slot name="empty" /></div>
  {/if}
  {#if atMin && !atMax}
    <p id="{id}-limit" class:bx--field-repeater__limit={true}>
      {minText(min)}
    </p>
  {/if}
  {#if !readonly}
    <div class:bx--field-repeater__footer={true}>
      {#if atMax}
        <p id="{id}-limit" class:bx--field-repeater__limit={true}>
          {maxText(max)}
        </p>
      {:else}
        <Button kind="tertiary" size="field" icon={Add} on:click={add}>
          {addText(itemName, count)}
        </Button>
      {/if}
    </div>
  {/if}
  <div role="status" class:bx--visually-hidden={true}>{statusText}</div>
</FormGroup>
