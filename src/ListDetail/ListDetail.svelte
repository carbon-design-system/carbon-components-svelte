<script>
  /**
   * @event {{ id: string | number; trigger: "item" | "previous" | "next" }} open - Cancelable. Dispatched before another item opens. Setting `selectedId` dispatches nothing, and neither does the browser's Back.
   * @event {{ id: string | number; trigger: "close-button" | "escape-key" }} close - Cancelable. Dispatched before the details close.
   * @slot {{ open: (id: string | number) => void }} list - The list, such as a `ContainedList` of `ListDetailItem`. For a list of your own, call `open` with the id of an item.
   * @slot {{}} detail - The details of the selected item. Their first heading gets the focus when an item opens.
   * @restProps {div}
   */

  /**
   * @typedef {object} ListDetailContext
   * @property {import("svelte/store").Readable<string>} selectedId
   * @property {(id: string | number) => void} open
   */

  /** @typedef {"backToList" | "previousItem" | "nextItem" | "closeDetails" | "itemPosition" | "itemNotInList" | "itemDetails"} ListDetailTranslationId */

  /**
   * Specify the id of the item whose details show. With `""`, `null` or
   * `undefined`, nothing is open and the list has all the room.
   * @type {string | number | null | undefined}
   * @bindable writable
   */
  export let selectedId = "";

  /**
   * Specify the ids of all items in the order of the list, for the previous
   * and next buttons and "3 of 24". Include the items on other pages.
   * Without it, the bar has only a button to close.
   * @type {ReadonlyArray<string | number> | undefined}
   */
  export let ids = undefined;

  /**
   * Specify the name of the list. It is also the text of the button that
   * goes back to it where the details take its place.
   */
  export let listText = "List";

  /**
   * Specify the name of the details, such as the title of the item. Screen
   * readers say it after the previous or next button.
   * @type {string | undefined}
   */
  export let detailText = undefined;

  /**
   * Set to `true` to make it as high as its parent, with a scroll bar for
   * each side. The parent needs a height of its own. Otherwise the list
   * scrolls with the page, and the details stay in view.
   */
  export let fill = false;

  /** Default translation ids */
  export const translationIds = /** @type {const} */ ({
    backToList: "backToList",
    previousItem: "previousItem",
    nextItem: "nextItem",
    closeDetails: "closeDetails",
    itemPosition: "itemPosition",
    itemNotInList: "itemNotInList",
    itemDetails: "itemDetails",
  });

  /**
   * Override the default translation ids.
   * @type {(id: ListDetailTranslationId, params?: { list?: string; index?: number; total?: number; locale?: string }) => string}
   */
  export let translateWithId = (id, params = {}) =>
    translate?.(id, params) ??
    defaultTranslations[id].replace(/\{(\w+)\}/g, (_, key) => {
      const value = params[/** @type {keyof typeof params} */ (key)];
      return typeof value === "number"
        ? value.toLocaleString(params.locale ?? "en-US")
        : (value ?? "");
    });

  /** Set an id for the outer element */
  export let id = useId("list-detail");

  /**
   * Obtain a reference to the outer element.
   * @type {null | HTMLDivElement}
   * @bindable readonly
   */
  export let ref = null;

  import { createEventDispatcher, onMount, setContext, tick } from "svelte";
  import { writable } from "svelte/store";
  import Button from "../Button/Button.svelte";
  import BuiltinArrowLeft from "../icons/ArrowLeft.svelte";
  import BuiltinChevronDown from "../icons/ChevronDown.svelte";
  import BuiltinChevronUp from "../icons/ChevronUp.svelte";
  import BuiltinClose from "../icons/Close.svelte";
  import { createAnnouncerChannel } from "../utils/announcer.js";
  import { focusIsFree, focusQuietly } from "../utils/focus.js";
  import { getIconContext } from "../utils/icon-context.js";
  import { createIdScope, useId } from "../utils/id-scope.js";
  import { isImeComposition } from "../utils/ime-composition.js";
  import { isEditableTarget } from "../utils/is-editable-target.js";
  import { getLocaleContext } from "../utils/locale-context.js";
  import { joinStack } from "../utils/sticky-stack.js";
  import { getTranslateContext } from "../utils/translate-context.js";

  const localeContext = getLocaleContext();

  const HEADING = "h1, h2, h3, h4, h5, h6, [role='heading']";

  createIdScope(id);

  const {
    ArrowLeft = BuiltinArrowLeft,
    ChevronDown = BuiltinChevronDown,
    ChevronUp = BuiltinChevronUp,
    Close = BuiltinClose,
  } = getIconContext();
  const dispatch = createEventDispatcher();
  const translate = getTranslateContext();
  const channel = createAnnouncerChannel(() => ref);

  /** @type {Record<ListDetailTranslationId, string>} */
  const defaultTranslations = {
    [translationIds.backToList]: "Back to {list}",
    [translationIds.previousItem]: "Previous",
    [translationIds.nextItem]: "Next",
    [translationIds.closeDetails]: "Close",
    [translationIds.itemPosition]: "{index} of {total}",
    [translationIds.itemNotInList]: "Not in this list",
    [translationIds.itemDetails]: "Details",
  };

  /** @type {null | HTMLDivElement} */
  let listRef = null;
  /** @type {null | HTMLDivElement} */
  let detailRef = null;
  /** @type {null | HTMLDivElement} */
  let contentRef = null;
  /** @type {null | ReturnType<typeof joinStack>} */
  let stack = null;
  let top = 0;
  /** How far below the edge of the page that is. */
  let inset = 0;

  /** @param {typeof selectedId} value */
  const textOf = (value) => String(value ?? "");

  const selected = writable(textOf(selectedId));
  setContext("carbon:ListDetail", { selectedId: selected, open });

  $: selectedText = textOf(selectedId);
  $: selected.set(selectedText);
  $: isOpen = selectedText !== "";
  $: index = ids?.findIndex((item) => textOf(item) === selectedText) ?? -1;
  $: stack?.update(!fill);

  /**
   * What moved to the item: a button of the bar, or an item of the list.
   * @type {null | "item" | "previous" | "next" | "close"}
   */
  let cause = null;
  /** @type {null | HTMLElement} */
  let opener = null;
  let prevText = selectedText;

  $: if (selectedText !== prevText) {
    follow(prevText, selectedText);
    prevText = selectedText;
  }

  let stepping = false;
  let prevDetailText = detailText;

  // The name often comes with the data, after the item has changed.
  $: if (detailText !== prevDetailText) {
    prevDetailText = detailText;
    if (stepping && detailText) channel.announce(detailText);
  }

  /**
   * Move the focus and the scroll positions along with the item.
   * @param {string} from
   * @param {string} to
   */
  async function follow(from, to) {
    if (!ref) return;
    const why = cause;
    cause = null;
    stepping = why === "previous" || why === "next";
    const hadFocus = ref.contains(document.activeElement);
    await tick();
    if (!ref || textOf(selectedId) !== to) return;
    const lostFocus = hadFocus && focusIsHidden();
    if (to === "") {
      if (why === "close" || lostFocus) focusItem(from);
      return;
    }
    if (why === null) showInList(to);
    if (detailRef) detailRef.scrollTop = 0;
    if (stepping) {
      itemOf(to)?.scrollIntoView({ block: "nearest" });
      if (!isBesideList()) showStart();
    } else if (why === "item" || lostFocus) {
      focusDetail();
    }
  }

  function focusIsHidden() {
    const active = document.activeElement;
    // Chrome takes the focus from a hidden element in a later task.
    return focusIsFree(null) || active?.getClientRects().length === 0;
  }

  function isBesideList() {
    return !!listRef && listRef.getClientRects().length > 0;
  }

  /** @param {string} item */
  function itemOf(item) {
    if (!listRef) return null;
    for (const node of listRef.querySelectorAll("[data-list-detail-id]")) {
      if (node instanceof HTMLElement && node.dataset.listDetailId === item)
        return node;
    }
    return null;
  }

  function showStart() {
    if (ref && ref.getBoundingClientRect().top < inset) ref.scrollIntoView();
  }

  function focusDetail() {
    if (!detailRef) return;
    if (!isBesideList()) showStart();
    const heading = contentRef?.querySelector(HEADING);
    const target = heading instanceof HTMLElement ? heading : detailRef;
    if (!target.hasAttribute("tabindex")) target.tabIndex = -1;
    focusQuietly(target, { preventScroll: true });
  }

  /** @param {string} item */
  function focusItem(item) {
    const target =
      itemOf(item) ?? (opener?.isConnected ? opener : null) ?? listRef;
    if (!target) return;
    focusQuietly(target, { preventScroll: true });
    if (target === listRef) return;
    target.scrollIntoView({ block: "nearest" });
    // After the browser's Back, Chrome restores the scroll position later.
    requestAnimationFrame(() => target.scrollIntoView({ block: "nearest" }));
  }

  /**
   * Scrolls the list's own side only, so the page doesn't move by itself.
   * @param {string} item
   */
  function showInList(item) {
    const node = fill && isBesideList() ? itemOf(item) : null;
    if (!node || !listRef) return;
    const { top, bottom } = node.getBoundingClientRect();
    const box = listRef.getBoundingClientRect();
    if (top < box.top) listRef.scrollTop += top - box.top;
    else if (bottom > box.bottom) listRef.scrollTop += bottom - box.bottom;
  }

  /**
   * @param {string | number} next
   * @param {"item" | "previous" | "next"} [trigger]
   */
  function open(next, trigger = "item") {
    if (textOf(next) === textOf(selectedId)) {
      focusDetail();
      return;
    }
    if (!dispatch("open", { id: next, trigger }, { cancelable: true })) return;
    if (trigger === "item") {
      const active = document.activeElement;
      opener = active instanceof HTMLElement ? active : null;
    }
    cause = trigger;
    selectedId = next;
  }

  /** @param {"close-button" | "escape-key"} trigger */
  function close(trigger) {
    if (selectedId == null || selectedId === "") return;
    if (!dispatch("close", { id: selectedId, trigger }, { cancelable: true }))
      return;
    cause = "close";
    selectedId = "";
  }

  /** @param {-1 | 1} by */
  function step(by) {
    const next = index === -1 ? undefined : ids?.[index + by];
    if (next !== undefined) open(next, by === 1 ? "next" : "previous");
  }

  /** @param {KeyboardEvent} event */
  function handleKeydown(event) {
    if (
      event.key !== "Escape" ||
      !isOpen ||
      event.defaultPrevented ||
      isImeComposition(event) ||
      isEditableTarget(event.target)
    ) {
      return;
    }
    event.preventDefault();
    close("escape-key");
  }

  onMount(() => {
    const disconnect = channel.connect();
    showInList(selectedText);
    if (ref) {
      stack = joinStack(
        ref,
        !fill,
        (...offsets) => {
          [top, inset] = offsets;
        },
        { covers: false },
      );
    }
    return () => {
      disconnect();
      stack?.leave();
    };
  });
</script>

<div
  {id}
  {...$$restProps}
  bind:this={ref}
  class={["bx--list-detail", fill && "bx--list-detail--fill", $$restProps.class]
    .filter(Boolean)
    .join(" ")}
  style:--bx-list-detail-top={fill || top === 0 ? undefined : `${top}px`}
  style:--bx-list-detail-inset={fill || inset === 0 ? undefined : `${inset}px`}
>
  <!-- svelte-ignore a11y-no-static-element-interactions -->
  <div
    class:bx--list-detail__panes={true}
    class:bx--list-detail__panes--open={isOpen}
    on:keydown={handleKeydown}
  >
    <div
      bind:this={listRef}
      role="region"
      aria-label={listText}
      tabindex="-1"
      class:bx--list-detail__list={true}
    >
      <slot name="list" {open} />
    </div>
    {#if isOpen}
      <div
        bind:this={detailRef}
        role="region"
        aria-label={detailText || translateWithId("itemDetails")}
        tabindex="-1"
        class:bx--list-detail__detail={true}
      >
        <div class:bx--list-detail__bar={true}>
          <Button
            kind="ghost"
            size="field"
            icon={ArrowLeft}
            iconPosition="start"
            class="bx--list-detail__back"
            aria-label={translateWithId("backToList", { list: listText })}
            on:click={() => close("close-button")}>{listText}</Button
          >
          {#if ids}
            <span class:bx--list-detail__position={true}>
              <bdi>
                {index === -1
                  ? translateWithId("itemNotInList")
                  : translateWithId("itemPosition", {
                      index: index + 1,
                      total: ids.length,
                      locale: $localeContext.locale,
                    })}
              </bdi>
            </span>
            <Button
              kind="ghost"
              size="field"
              icon={ChevronUp}
              iconDescription={translateWithId("previousItem")}
              aria-disabled={index <= 0 ? "true" : undefined}
              on:click={() => step(-1)}
            />
            <Button
              kind="ghost"
              size="field"
              icon={ChevronDown}
              iconDescription={translateWithId("nextItem")}
              tooltipAlignment="end"
              aria-disabled={index === -1 || index === ids.length - 1
                ? "true"
                : undefined}
              on:click={() => step(1)}
            />
          {/if}
          <Button
            kind="ghost"
            size="field"
            icon={Close}
            iconDescription={translateWithId("closeDetails")}
            tooltipAlignment="end"
            class="bx--list-detail__close"
            on:click={() => close("close-button")}
          />
        </div>
        <div bind:this={contentRef} class:bx--list-detail__content={true}>
          <slot name="detail" />
        </div>
      </div>
    {/if}
  </div>
</div>
