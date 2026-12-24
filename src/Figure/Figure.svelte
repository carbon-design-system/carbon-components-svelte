<script>
  /**
   * One frame for a table, a chart, code or an image: a title at the start,
   * actions at the end, and the content below.
   * @event {null} copy - Dispatched after `copyText` was copied.
   * @event {{ error: unknown }} copy:error - Dispatched when copying failed.
   * @restProps {figure}
   * @slot {{}} actions - `ActionBarButton`s between Copy and Open.
   * @slot {{}} expanded - A larger version of the content. Adds an Open button that shows it in a modal.
   */

  /** Specify the title, which also names the figure. */
  export let titleText = "";

  /** Specify the smaller line below the title. */
  export let descriptionText = "";

  /**
   * Specify the text to copy, such as a table as CSV. Adds a Copy button.
   * @type {string | undefined}
   */
  export let copyText = undefined;

  /**
   * Set to `true` to let content that is wider than the figure scroll
   * sideways. `DataTable` and `CodeSnippet` scroll by themselves.
   */
  export let scrollable = false;

  /** Set to `true` to open the modal with the `expanded` slot. */
  export let open = false;

  /**
   * Specify the smaller line in the modal, when it differs from
   * `descriptionText`.
   * @type {string | undefined}
   */
  export let expandedDescriptionText = undefined;

  /** Specify the label of the Copy button. */
  export let copyButtonText = "Copy";

  /** Specify the label of the Copy button after it copied. */
  export let copiedText = "Copied!";

  /** Specify the label of the Copy button after copying failed. */
  export let copyErrorText = "Failed to copy";

  /** Specify the label of the button that opens the modal. */
  export let openText = "Open";

  /** Specify the label of the button that closes the modal. */
  export let closeText = "Close";

  /** Specify the label of the menu with the actions that don't fit. */
  export let moreText = "More";

  /** Set an id for the figure element. */
  export let id = useId("figure");

  /**
   * Obtain a reference to the figure element.
   * @bindable readonly
   * @type {null | HTMLElement}
   */
  export let ref = null;

  import { createEventDispatcher, onMount, setContext } from "svelte";
  import { writable } from "svelte/store";
  import ActionBar from "../ActionBar/ActionBar.svelte";
  import ActionBarButton from "../ActionBar/ActionBarButton.svelte";
  import Modal from "../Modal/Modal.svelte";
  import Portal from "../Portal/Portal.svelte";
  import { FIGURE_CONTEXT_KEY } from "../constants/context-keys.js";
  import BuiltinCheckmark from "../icons/Checkmark.svelte";
  import BuiltinCopy from "../icons/Copy.svelte";
  import BuiltinMaximize from "../icons/Maximize.svelte";
  import { createAnnouncerChannel } from "../utils/announcer.js";
  import {
    COPY_FEEDBACK_TIMEOUT_MS,
    createCopyFeedbackState,
  } from "../utils/copy-feedback.js";
  import { copyText as writeText } from "../utils/copy-text.js";
  import { getIconContext } from "../utils/icon-context.js";
  import { createIdScope, useId } from "../utils/id-scope.js";
  import { observeResize } from "../utils/shared-observer.js";

  const {
    Checkmark = BuiltinCheckmark,
    Copy = BuiltinCopy,
    Maximize = BuiltinMaximize,
  } = getIconContext();

  const dispatch = createEventDispatcher();
  const channel = createAnnouncerChannel(() => ref);

  createIdScope(id);

  $: titleId = titleText ? `title-${id}` : undefined;

  /**
   * Names a `DataTable` that has no title of its own.
   * @type {import("svelte/store").Writable<string | undefined>}
   */
  const labelledBy = writable(titleId);
  setContext(FIGURE_CONTEXT_KEY, { titleId: labelledBy });
  $: labelledBy.set(titleId);

  $: hasActions = copyText !== undefined || $$slots.actions || $$slots.expanded;

  let copied = false;
  let copyFailed = false;
  const copyFeedback = createCopyFeedbackState(() => {
    const { feedbackOpen, isError } = copyFeedback;
    // The feedback fades out as a tooltip; here only the label changes.
    const shown = feedbackOpen && copyFeedback.animation !== "fade-out";
    if (shown && !copied && !copyFailed) {
      channel.announce(isError ? copyErrorText : copiedText);
    }
    copied = shown && !isError;
    copyFailed = shown && isError;
  });

  async function handleCopy() {
    try {
      await copyFeedback.onClick(async () => {
        await writeText(copyText ?? "");
        dispatch("copy");
      }, COPY_FEEDBACK_TIMEOUT_MS);
    } catch (error) {
      dispatch("copy:error", { error });
    }
  }

  onMount(() => {
    const disconnect = channel.connect();
    return () => {
      copyFeedback.cleanup();
      disconnect();
    };
  });

  /** @type {null | HTMLAnchorElement | HTMLButtonElement} */
  let openRef = null;
  let openedByButton = false;

  function handleOpen() {
    openedByButton = true;
    open = true;
  }

  // Open can be an item of the "More" menu, which is gone once it opened
  // the modal, or move there while the modal is open.
  function returnFocusTo() {
    if (!openedByButton) return null;
    openedByButton = false;
    return openRef?.matches(".bx--action-bar__button--collapsed")
      ? /** @type {HTMLElement | null} */ (
          ref?.querySelector(".bx--action-bar__more")
        )
      : openRef;
  }

  let overflows = false;

  /**
   * The keyboard can only scroll a box that takes focus.
   * @param {HTMLElement} node
   */
  function trackOverflow(node) {
    const update = () => {
      // 1px absorbs sub-pixel sizes.
      overflows = node.scrollWidth - node.clientWidth > 1;
    };
    const stops = [node, ...node.children].map((element) =>
      observeResize(element, update),
    );
    return {
      destroy() {
        for (const stop of stops) stop();
      },
    };
  }
</script>

<figure
  bind:this={ref}
  {id}
  aria-labelledby={$$restProps["aria-label"] ? undefined : titleId}
  {...$$restProps}
  class:bx--figure={true}
>
  {#if titleText || descriptionText || hasActions}
    <figcaption class:bx--figure__caption={true}>
      <div class:bx--figure__text={true}>
        {#if titleText}
          <div id={titleId} class:bx--figure__title={true}>
            <bdi>{titleText}</bdi>
          </div>
        {/if}
        {#if descriptionText}
          <div class:bx--figure__description={true}>
            <bdi>{descriptionText}</bdi>
          </div>
        {/if}
      </div>
      {#if hasActions}
        <ActionBar
          size="sm"
          {moreText}
          aria-labelledby={titleId}
          class="bx--figure__actions"
        >
          {#if copyText !== undefined}
            <ActionBarButton
              icon={copied ? Checkmark : Copy}
              labelText={copied
                ? copiedText
                : copyFailed
                  ? copyErrorText
                  : copyButtonText}
              on:click={handleCopy}
            />
          {/if}
          <slot name="actions" />
          {#if $$slots.expanded}
            <ActionBarButton
              bind:ref={openRef}
              icon={Maximize}
              labelText={openText}
              aria-haspopup="dialog"
              on:click={handleOpen}
            />
          {/if}
        </ActionBar>
      {/if}
    </figcaption>
  {/if}
  {#if scrollable}
    <!-- svelte-ignore a11y-no-noninteractive-tabindex -->
    <div
      use:trackOverflow
      class:bx--figure__scroll={true}
      role={overflows ? "region" : undefined}
      aria-labelledby={overflows ? titleId : undefined}
      tabindex={overflows ? 0 : undefined}
    >
      <slot />
    </div>
  {:else}
    <slot />
  {/if}
</figure>

<!-- In a portal, so that `Prose`, a chat log or a clipping ancestor doesn't
  style, announce or cut the modal. -->
{#if $$slots.expanded}
  <Portal>
    <Modal
      bind:open
      lazy
      passiveModal
      size="lg"
      modalHeading={titleText}
      modalLabel={expandedDescriptionText ?? descriptionText}
      iconDescription={closeText}
      {returnFocusTo}
    >
      <slot name="expanded" />
    </Modal>
  </Portal>
{/if}
