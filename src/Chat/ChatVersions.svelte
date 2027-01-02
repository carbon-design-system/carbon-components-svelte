<script>
  /**
   * Turn between the versions of an answer or a question in one place: an
   * arrow back, "2 of 3" and an arrow forward. It holds no messages, only
   * the page. Inside an `ActionBar` the arrows are two of its buttons.
   *
   * @event {{ page: number }} change - Dispatched when the user turns to another version.
   * @restProps {div}
   */

  /**
   * Specify the version that is shown, from 1.
   * @bindable writable
   */
  export let page = 1;

  /** Specify how many versions there are. With one, nothing is shown. */
  export let count = 1;

  /** Specify what is different in this version, such as "Shorter" */
  export let note = "";

  /** Specify the accessible name of the group */
  export let labelText = "Versions";

  /** Specify the name of the button that turns back */
  export let backwardText = "Previous version";

  /** Specify the name of the button that turns forward */
  export let forwardText = "Next version";

  /**
   * Specify the text between the buttons.
   * `locale` is the one of `setLocaleContext`.
   * @type {(page: number, count: number, locale?: string) => string}
   */
  export let statusText = (page, count, locale) =>
    `${page.toLocaleString(locale)} of ${count.toLocaleString(locale)}`;

  import { createEventDispatcher, getContext } from "svelte";
  import ActionBarButton from "../ActionBar/ActionBarButton.svelte";
  import ActionBarGroup from "../ActionBar/ActionBarGroup.svelte";
  import BuiltinChevronLeft from "../icons/ChevronLeft.svelte";
  import BuiltinChevronRight from "../icons/ChevronRight.svelte";
  import { getIconContext } from "../utils/icon-context.js";
  import { useId } from "../utils/id-scope.js";
  import { getLocaleContext } from "../utils/locale-context.js";
  import { titleWhenTruncated } from "../utils/title-when-truncated.js";

  const localeContext = getLocaleContext();
  const {
    ChevronLeft = BuiltinChevronLeft,
    ChevronRight = BuiltinChevronRight,
  } = getIconContext();

  const dispatch = createEventDispatcher();
  const bar = getContext("carbon:ActionBar");
  const statusId = useId("chat-versions-status");
  // Inside a bar the buttons take its size.
  const buttonProps = bar ? {} : { size: "small" };

  $: current = Math.min(Math.max(page, 1), count);

  /** @param {number} next */
  function turn(next) {
    if (next < 1 || next > count) return;
    page = next;
    dispatch("change", { page });
  }

  /**
   * The bar has to know the width of the number, or it would show more
   * buttons than fit.
   * @param {HTMLElement} node
   */
  function measuredByBar(node) {
    const unregister = bar?.register({
      id: statusId,
      kind: "item",
      node,
      groupId: undefined,
      priority: 0,
      pinned: true,
      focusable: false,
      managed: false,
      label: "",
      icon: undefined,
      disabled: false,
      checked: undefined,
      shortcut: "",
      danger: false,
      activate() {},
    });
    return { destroy: () => unregister?.() };
  }
</script>

{#if count > 1}
  <ActionBarGroup
    {labelText}
    {...$$restProps}
    class={["bx--chat-versions", $$restProps.class].filter(Boolean).join(" ")}
  >
    <ActionBarButton
      {...buttonProps}
      pinned
      labelText={backwardText}
      icon={ChevronLeft}
      disabled={current === 1}
      on:click={() => turn(current - 1)}
    />
    <!-- As wide as the last one, so that the arrows stay in place. -->
    <span
      use:measuredByBar
      role="status"
      dir="auto"
      style:min-width="{statusText(count, count, $localeContext.locale)
        .length}ch"
      class:bx--chat-versions__status={true}
      >{statusText(current, count, $localeContext.locale)}</span
    >
    <ActionBarButton
      {...buttonProps}
      pinned
      labelText={forwardText}
      icon={ChevronRight}
      disabled={current === count}
      on:click={() => turn(current + 1)}
    />
    {#if note}
      <span
        use:titleWhenTruncated
        class:bx--chat-versions__note={true}
        dir="auto">{note}</span
      >
    {/if}
  </ActionBarGroup>
{/if}
