<script>
  /**
   * @typedef {{ id: string; text: string; subtitleText?: string; disabled?: boolean }} DecisionQueueOption
   * @typedef {{ id: string; titleText: string; subtitleText?: string; options: ReadonlyArray<DecisionQueueOption>; suggestedId?: string; columns?: number }} DecisionQueueItem
   */

  /**
   * Choices that wait for a person, such as the questions of agents. One is
   * open and the others wait below it.
   *
   * @template {DecisionQueueItem} [Item=DecisionQueueItem]
   * @event {{ id: string; optionId: string }} change - Dispatched when the user presses an answer, before it is final.
   * @event {{ id: string; optionId: string }} decide - Dispatched when the user makes the selected answer final. Remove the item from `items` once it is.
   * @event {{ id: string }} defer - Dispatched when the user wants to decide later. Move the item to the end of `items`.
   * @event {{ id: string }} reply - Dispatched when no answer fits, to open a message field.
   * @slot {{ item: Item; option: Item["options"][number] }} - The picture of an answer, above its text.
   * @slot {{ item: Item; size: "xs" | "sm" | "md" }} avatar - Who asks: before the question, and beside the suggested answer.
   * @restProps {section}
   */

  /**
   * Specify the open decisions, in the order they are asked. An item can have
   * more fields, for the slots.
   * @type {ReadonlyArray<Item>}
   */
  export let items = [];

  /**
   * Set the selected answers: the `id` of an option by the `id` of its item.
   * An item without one starts with its `suggestedId`.
   * @type {Record<string, string>}
   * @bindable writable
   */
  export let selectedIds = {};

  /**
   * Specify the `id` of the item that is open. Defaults to the first one.
   * @type {string | undefined}
   * @bindable writable
   */
  export let openId = undefined;

  /**
   * Specify the size. Use `"sm"` in a narrow panel.
   * @type {"sm" | "md"}
   */
  export let size = "md";

  /**
   * Specify how many waiting items to show. A button shows the others. One
   * more than that is shown at once.
   */
  export let max = 3;

  /** Specify the heading. It also names the region. */
  export let labelText = "Decisions";

  /**
   * Specify the heading level, to fit the page outline.
   * Inside a `Section`, defaults to one level below the section's heading;
   * otherwise, to 2.
   * @type {1 | 2 | 3 | 4 | 5 | 6 | undefined}
   */
  export let headingLevel = undefined;

  /** Specify the text of the button that makes the answer final */
  export let decideText = "Use";

  /** Specify the text of the button that puts the item last */
  export let deferText = "Later";

  /** Set to `true` to leave out the button to reply */
  export let hideReply = false;

  /** Specify the name of the button to reply, when no answer fits */
  export let replyText = "Reply";

  /** Specify the mark of the suggested answer */
  export let suggestedText = "Suggested";

  /** Specify the name of the list of waiting items, for screen readers */
  export let waitingText = "Waiting";

  /**
   * Specify the text of the button that shows the other waiting items.
   * `locale` is the one of `setLocaleContext`.
   * @type {(count: number, locale?: string) => string}
   */
  export let moreText = (count, locale) =>
    `${count.toLocaleString(locale)} more`;

  /** Specify the text shown when there is nothing to decide */
  export let emptyText = "Nothing to decide";

  /** Set an id for the region */
  export let id = useId("decision-queue");

  /**
   * Obtain a reference to the section element.
   * @bindable readonly
   * @type {null | HTMLElement}
   */
  export let ref = null;

  import { createEventDispatcher, getContext, tick } from "svelte";
  import Button from "../Button/Button.svelte";
  import ContainedList from "../ContainedList/ContainedList.svelte";
  import ContainedListItem from "../ContainedList/ContainedListItem.svelte";
  import ItemLabel from "../ItemLabel/ItemLabel.svelte";
  import Layer from "../Layer/Layer.svelte";
  import RadioTile from "../Tile/RadioTile.svelte";
  import TileGroup from "../Tile/TileGroup.svelte";
  import BuiltinChat from "../icons/Chat.svelte";
  import { focusIsFree, focusQuietly } from "../utils/focus.js";
  import { getIconContext } from "../utils/icon-context.js";
  import { createIdScope, useId } from "../utils/id-scope.js";
  import { getLocaleContext } from "../utils/locale-context.js";
  import { overflowTitle } from "../utils/overflow-title.js";

  createIdScope(id);

  const { Chat = BuiltinChat } = getIconContext();
  const dispatch = createEventDispatcher();
  const localeContext = getLocaleContext();

  // Undefined outside a `Section`; `$sectionLevel` is read only when it is set.
  /** @type {import("svelte/store").Readable<1 | 2 | 3 | 4 | 5 | 6>} */
  const sectionLevel = getContext("carbon:Section");

  /** @type {null | HTMLDivElement} */
  let openRef = null;
  /** @type {null | HTMLDivElement} */
  let waitingRef = null;
  let showsAll = false;

  /**
   * The item of a pressed "Later", until the page has moved it.
   * @type {undefined | { id: string, items: ReadonlyArray<Item>, order: string }}
   */
  let deferred;
  // The user pressed a button that leads to another item.
  let goesOn = false;

  $: headingTag = `h${
    headingLevel ?? (sectionLevel ? Math.min($sectionLevel + 1, 6) : 2)
  }`;
  $: openId = resolveOpen(items, openId);
  $: item = items.find((one) => one.id === openId);
  $: follow(openId);
  $: answerId = item && answerOf(item, selectedIds);
  $: waiting = items.filter((one) => one !== item);
  $: shown =
    showsAll || waiting.length <= max + 1 ? waiting : waiting.slice(0, max);
  $: hidden = waiting.length - shown.length;
  $: columns = item ? (item.columns ?? columnsOf(item)) : 1;
  /** @type {"small" | "field"} */
  $: buttonSize = size === "sm" ? "small" : "field";

  /** @param {ReadonlyArray<Item>} items */
  function orderOf(items) {
    return JSON.stringify(items.map((one) => one.id));
  }

  /**
   * @param {ReadonlyArray<Item>} items
   * @param {string | undefined} openId
   */
  function resolveOpen(items, openId) {
    const first = items[0]?.id;
    if (!items.some((one) => one.id === openId)) {
      deferred = undefined;
      return first;
    }
    if (deferred && deferred.id !== openId) deferred = undefined;
    if (deferred && first !== openId) {
      // The page can change its array in place.
      const hasMoved =
        deferred.items !== items || deferred.order !== orderOf(items);
      if (!hasMoved) return openId;
      deferred = undefined;
      return first;
    }
    return openId;
  }

  /**
   * @param {DecisionQueueItem} item
   * @param {Record<string, string>} selectedIds
   */
  function answerOf(item, selectedIds) {
    const answerId = selectedIds[item.id] ?? item.suggestedId;
    return item.options.find(
      (option) => option.id === answerId && !option.disabled,
    )?.id;
  }

  /** @param {DecisionQueueItem} item */
  function columnsOf({ options }) {
    if (!$$slots.default) return 1;
    return options.length === 4 ? 2 : Math.min(options.length, 3);
  }

  let wasOpen = openId;

  /** @param {string | undefined} openId */
  function follow(openId) {
    if (openId === wasOpen) return;
    wasOpen = openId;
    // Somebody else can settle the item that has the focus.
    const hadFocus = !!openRef?.contains(document.activeElement);
    if (goesOn || hadFocus) focusAnswer();
    goesOn = false;
  }

  async function focusAnswer() {
    await tick();
    if (!ref || !focusIsFree(ref)) return;
    const answer =
      openRef?.querySelector("input:checked") ??
      openRef?.querySelector("input:not(:disabled)");
    const target = answer instanceof HTMLElement ? answer : ref;
    focusQuietly(target, { preventScroll: true });
    openRef?.scrollIntoView?.({ block: "nearest" });
  }

  /** @param {string} optionId */
  function select(optionId) {
    if (!item) return;
    goesOn = false;
    selectedIds = { ...selectedIds, [item.id]: optionId };
    dispatch("change", { id: item.id, optionId });
  }

  function decide() {
    if (!item || answerId === undefined) return;
    deferred = undefined;
    goesOn = true;
    dispatch("decide", { id: item.id, optionId: answerId });
  }

  function defer() {
    if (!item) return;
    deferred = { id: item.id, items, order: orderOf(items) };
    goesOn = true;
    dispatch("defer", { id: item.id });
  }

  function reply() {
    if (!item) return;
    goesOn = false;
    dispatch("reply", { id: item.id });
  }

  /** @param {string} id */
  function open(id) {
    goesOn = true;
    openId = id;
  }

  async function showAll() {
    const next = shown.length;
    showsAll = true;
    await tick();
    const row = waitingRef?.querySelectorAll("li > button")[next];
    if (row instanceof HTMLElement) row.focus();
  }
</script>

<section
  {id}
  tabindex="-1"
  aria-labelledby={$$restProps["aria-label"] ? undefined : `${id}-heading`}
  {...$$restProps}
  bind:this={ref}
  class={[
    "bx--decision-queue",
    size === "sm" && "bx--decision-queue--sm",
    $$restProps.class,
  ]
    .filter(Boolean)
    .join(" ")}
>
  <div class:bx--decision-queue__header={true}>
    <svelte:element
      this={headingTag}
      id="{id}-heading"
      class:bx--decision-queue__heading={true}>{labelText}</svelte:element
    >
    <span class:bx--decision-queue__count={true}
      >{items.length.toLocaleString($localeContext.locale)}</span
    >
  </div>
  {#if item}
    <div bind:this={openRef} class:bx--decision-queue__open={true}>
      <ItemLabel subtitleText={item.subtitleText}>
        <svelte:fragment slot="start"
          >{#if $$slots.avatar}<slot
              name="avatar"
              {item}
              {size}
            />{/if}</svelte:fragment
        >
        <span slot="titleChildren" id="{id}-question" dir="auto"
          >{item.titleText}</span
        >
      </ItemLabel>
      {#if item.subtitleText}
        <span id="{id}-about" hidden>{item.subtitleText}</span>
      {/if}
      <Layer>
        {#key item.id}
          <TileGroup
            size="sm"
            aria-labelledby="{id}-question"
            aria-describedby={item.subtitleText ? `${id}-about` : undefined}
            selected={answerId}
            style="--ccs-decision-queue-columns: {columns}"
            class={[
              "bx--decision-queue__answers",
              $$slots.default && "bx--decision-queue__answers--drawn",
            ]
              .filter(Boolean)
              .join(" ")}
            on:select={({ detail }) => select(detail)}
          >
            {#each item.options as option (option.id)}
              <RadioTile value={option.id} disabled={option.disabled}>
                {#if $$slots.default}
                  <span class:bx--decision-queue__picture={true}
                    ><slot {item} {option} /></span
                  >
                {/if}
                <span class:bx--decision-queue__answer={true}>
                  <span><span dir="auto">{option.text}</span></span>
                  {#if option.id === item.suggestedId}
                    {#if $$slots.avatar}
                      <span
                        class:bx--decision-queue__mark={true}
                        title={suggestedText}
                        ><span aria-hidden="true"
                          ><slot name="avatar" {item} size="xs" /></span
                        ><span class:bx--visually-hidden={true}
                          >{suggestedText}</span
                        ></span
                      >
                    {:else}
                      <span class:bx--decision-queue__suggested={true}
                        >{suggestedText}</span
                      >
                    {/if}
                  {/if}
                </span>
                {#if option.subtitleText}
                  <span class:bx--decision-queue__subtitle={true}
                    ><span dir="auto">{option.subtitleText}</span></span
                  >
                {/if}
              </RadioTile>
            {/each}
          </TileGroup>
        {/key}
      </Layer>
      <div class:bx--decision-queue__actions={true}>
        <Button
          size={buttonSize}
          disabled={answerId === undefined}
          on:click={decide}>{decideText}</Button
        >
        {#if waiting.length > 0}
          <Button kind="ghost" size={buttonSize} on:click={defer}
            >{deferText}</Button
          >
        {/if}
        {#if !hideReply}
          <Button
            kind="ghost"
            size={buttonSize}
            class="bx--decision-queue__reply"
            icon={Chat}
            iconDescription={replyText}
            tooltipPosition="top"
            tooltipAlignment="end"
            on:click={reply}
          />
        {/if}
      </div>
    </div>
    {#if waiting.length > 0}
      <div bind:this={waitingRef} class:bx--decision-queue__waiting={true}>
        <ContainedList
          id="{id}-waiting"
          size={size === "sm" ? "sm" : "md"}
          labelText={waitingText}
          hideLabel
        >
          {#each shown as one (one.id)}
            <ContainedListItem interactive on:click={() => open(one.id)}>
              <span class:bx--decision-queue__row={true}>
                {#if $$slots.avatar}
                  <slot name="avatar" item={one} size="xs" />
                {/if}
                <span
                  dir="auto"
                  class:bx--decision-queue__title={true}
                  use:overflowTitle={{ lazy: true }}>{one.titleText}</span
                >
              </span>
            </ContainedListItem>
          {/each}
          {#if hidden > 0}
            <ContainedListItem interactive on:click={showAll}>
              <span dir="auto" class:bx--decision-queue__more={true}
                >{moreText(hidden, $localeContext.locale)}</span
              >
            </ContainedListItem>
          {/if}
        </ContainedList>
      </div>
    {/if}
  {:else}
    <p class:bx--decision-queue__empty={true}>{emptyText}</p>
  {/if}
</section>
