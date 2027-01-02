<script>
  /**
   * The count of a search in a text, a log or a tree, with buttons to the
   * match before and after. It stands beside a search field, or in an
   * `ActionBar`, whose buttons it joins.
   *
   * @event {null} previous - Dispatched for the match before: from its button, or Shift+Enter in `field`.
   * @event {null} next - Dispatched for the match after: from its button, or Enter in `field`.
   * @restProps {div}
   */

  /**
   * Specify how many matches there are. Leave it `undefined` while nothing is
   * searched: the count is then empty, and an empty field doesn't say "No
   * matches".
   * @type {number | undefined}
   */
  export let count = undefined;

  /** Specify which match is the current one, from 1, or 0 for none yet */
  export let position = 0;

  /**
   * Specify the size of the buttons, as the `size` of the `Search` beside
   * them. In an `ActionBar`, they have the size of the bar.
   * @type {"xs" | "sm" | "md" | "lg" | "xl"}
   */
  export let size = "lg";

  /**
   * Specify the search field, such as the `ref` of a `Search`. Enter in it goes
   * to the next match, and Shift+Enter to the previous one.
   * @type {null | HTMLInputElement}
   */
  export let field = null;

  /** @type {(position: number, count: number, locale?: string) => string} */
  const defaultMatchesText = (position, count, locale) => {
    if (count === 0) return "No matches";
    if (position > 0)
      return `${position.toLocaleString(locale)} of ${count.toLocaleString(locale)}`;
    return count === 1
      ? `${count.toLocaleString(locale)} match`
      : `${count.toLocaleString(locale)} matches`;
  };

  /**
   * Specify the text of the count, which screen readers say when it changes.
   * `locale` is the one of `setLocaleContext`.
   * @type {(position: number, count: number, locale?: string) => string}
   */
  export let matchesText = defaultMatchesText;

  /** Specify the name of the button to the match before */
  export let previousText = "Previous match";

  /** Specify the name of the button to the match after */
  export let nextText = "Next match";

  /** Specify the id of the root element. */
  export let id = useId("search-matches");

  import { createEventDispatcher, getContext, onMount } from "svelte";
  import { writable } from "svelte/store";
  import ActionBarButton from "../ActionBar/ActionBarButton.svelte";
  import ActionBarGroup from "../ActionBar/ActionBarGroup.svelte";
  import ActionBarText from "../ActionBar/ActionBarText.svelte";
  import { provideNoActionBar } from "../ActionBar/action-bar-alone.js";
  import BuiltinChevronDown from "../icons/ChevronDown.svelte";
  import BuiltinChevronUp from "../icons/ChevronUp.svelte";
  import { getIconContext } from "../utils/icon-context.js";
  import { useId } from "../utils/id-scope.js";
  import { isImeComposition } from "../utils/ime-composition.js";
  import { getLocaleContext } from "../utils/locale-context.js";
  import { normalizeSearchSize } from "../utils/size-aliases.js";

  const localeContext = getLocaleContext();
  const { ChevronDown = BuiltinChevronDown, ChevronUp = BuiltinChevronUp } =
    getIconContext();

  const BAR_SIZES = /** @type {const} */ ({
    xs: "xs",
    sm: "sm",
    lg: "md",
    xl: "lg",
  });

  const dispatch = createEventDispatcher();
  const inBar = getContext("carbon:ActionBar") !== undefined;
  /** @type {import("svelte/store").Writable<"xs" | "sm" | "md" | "lg">} */
  const barSize = writable("md");
  $: barSize.set(BAR_SIZES[normalizeSearchSize(size)]);

  if (!inBar) provideNoActionBar(barSize);

  $: disabled = !count;
  $: text =
    count === undefined
      ? ""
      : matchesText(position, count, $localeContext.locale);
  $: attach(field);

  /** @param {"previous" | "next"} direction */
  function step(direction) {
    if (count) dispatch(direction);
  }

  /** @param {KeyboardEvent} event */
  function handleKeydown(event) {
    if (
      event.key !== "Enter" ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey ||
      isImeComposition(event)
    ) {
      return;
    }
    // Not the submit of a form around the field.
    event.preventDefault();
    step(event.shiftKey ? "previous" : "next");
  }

  /** @type {null | HTMLInputElement} */
  let attached = null;

  /** @param {null | HTMLInputElement} next */
  function attach(next) {
    if (next === attached) return;
    attached?.removeEventListener("keydown", handleKeydown);
    attached = next;
    attached?.addEventListener("keydown", handleKeydown);
  }

  onMount(() => () => attach(null));
</script>

<div
  role="group"
  {id}
  {...$$restProps}
  class:bx--search-matches={true}
  class:bx--search-matches--bar={inBar}
>
  <ActionBarText id="{id}-count" role="status">{text}</ActionBarText>
  <ActionBarGroup role="presentation">
    <ActionBarButton
      id="{id}-previous"
      pinned
      icon={ChevronUp}
      labelText={previousText}
      {disabled}
      on:click={() => step("previous")}
    />
    <ActionBarButton
      id="{id}-next"
      pinned
      icon={ChevronDown}
      labelText={nextText}
      {disabled}
      on:click={() => step("next")}
    />
  </ActionBarGroup>
</div>
