<script>
  /**
   * @typedef {"errorTitle" | "errorSubtitle" | "permissionTitle" | "permissionSubtitle" | "notFoundTitle" | "notFoundSubtitle" | "noDataTitle" | "noDataSubtitle" | "offlineTitle" | "offlineSubtitle"} EmptyStateTranslationId
   */

  /**
   * @restProps {div}
   * @event {null} retry - Dispatched when the Retry button of `kind="error"` is clicked.
   * @slot {{}} - Actions, such as buttons, under the subtitle. With `kind="error"`, replaces the Retry button.
   * @slot {{}} illustration - Decorative art above the title, hidden from assistive technology. Use a pictogram; it draws at 64px, or 48px at `size="sm"`. An icon draws at its own size, so give it `size={32}`.
   * @slot {{}} titleChildren
   * @slot {{}} subtitleChildren
   */

  /**
   * Set a preset for a common reason the area is empty. It sets the default
   * title and subtitle, which `titleText`, `subtitleText` and their slots
   * replace. `"error"` also shows a Retry button that dispatches `retry`;
   * actions in the default slot replace it. The illustration stays yours to
   * set.
   * @type {undefined | "error" | "permission" | "not-found" | "no-data" | "offline"}
   */
  export let kind = undefined;

  /**
   * Specify the title.
   * Alternatively, use the named slot "titleChildren".
   * Defaults to the `kind`'s title.
   */
  export let titleText = "";

  /**
   * Specify one or two short lines under the title.
   * Alternatively, use the named slot "subtitleChildren", such as for a link.
   * Defaults to the `kind`'s subtitle.
   */
  export let subtitleText = "";

  /** Specify the text of the Retry button of `kind="error"`. */
  export let retryText = "Retry";

  /**
   * Set the size: `"lg"` for a page or panel, `"sm"` for a card, drawer or
   * table body.
   * @type {"sm" | "lg"}
   */
  export let size = "lg";

  /**
   * Specify the heading level of the title, to fit the page outline.
   * Inside a `Section`, defaults to one level below the section's heading;
   * otherwise to 3.
   * @type {1 | 2 | 3 | 4 | 5 | 6 | undefined}
   */
  export let headingLevel = undefined;

  /** Default translation ids */
  export const translationIds = /** @type {const} */ ({
    errorTitle: "errorTitle",
    errorSubtitle: "errorSubtitle",
    permissionTitle: "permissionTitle",
    permissionSubtitle: "permissionSubtitle",
    notFoundTitle: "notFoundTitle",
    notFoundSubtitle: "notFoundSubtitle",
    noDataTitle: "noDataTitle",
    noDataSubtitle: "noDataSubtitle",
    offlineTitle: "offlineTitle",
    offlineSubtitle: "offlineSubtitle",
  });

  /**
   * Override the default title and subtitle of each `kind`. Unset, it uses
   * `setTranslateContext`, then English.
   * @type {(id: EmptyStateTranslationId) => string}
   */
  export let translateWithId = function translateWithId(id) {
    return translate?.(id) ?? defaultTranslations[id];
  };

  import { createEventDispatcher, getContext } from "svelte";
  import Button from "../Button/Button.svelte";
  import { getTranslateContext } from "../utils/translate-context.js";

  const translate = getTranslateContext();
  const dispatch = createEventDispatcher();

  const defaultTranslations = {
    [translationIds.errorTitle]: "Something went wrong",
    [translationIds.errorSubtitle]:
      "This content couldn't load. Try again, or come back later.",
    [translationIds.permissionTitle]: "You don't have access",
    [translationIds.permissionSubtitle]:
      "Ask an administrator to give you access.",
    [translationIds.notFoundTitle]: "Not found",
    [translationIds.notFoundSubtitle]:
      "It may have been moved or deleted. Check the link, or search for it.",
    [translationIds.noDataTitle]: "No data yet",
    [translationIds.noDataSubtitle]: "Add data to see it here.",
    [translationIds.offlineTitle]: "You're offline",
    [translationIds.offlineSubtitle]:
      "Connect to the internet to see this content.",
  };

  /**
   * The title and subtitle ids of each kind.
   * @type {Record<string, [EmptyStateTranslationId, EmptyStateTranslationId]>}
   */
  const kindIds = {
    error: [translationIds.errorTitle, translationIds.errorSubtitle],
    permission: [
      translationIds.permissionTitle,
      translationIds.permissionSubtitle,
    ],
    "not-found": [
      translationIds.notFoundTitle,
      translationIds.notFoundSubtitle,
    ],
    "no-data": [translationIds.noDataTitle, translationIds.noDataSubtitle],
    offline: [translationIds.offlineTitle, translationIds.offlineSubtitle],
  };

  /**
   * @param {typeof translateWithId} translateFn
   * @param {EmptyStateTranslationId | undefined} id
   */
  function kindText(translateFn, id) {
    if (!id) return "";
    return translateFn?.(id) ?? defaultTranslations[id];
  }

  // Undefined outside a `Section`; `$sectionLevel` is read only when it is set.
  /** @type {import("svelte/store").Readable<1 | 2 | 3 | 4 | 5 | 6>} */
  const sectionLevel = getContext("carbon:Section");

  $: headingTag = `h${
    headingLevel ?? (sectionLevel ? Math.min($sectionLevel + 1, 6) : 3)
  }`;
  // An unknown kind, such as a typo, is no preset.
  $: ids = kind ? kindIds[kind] : undefined;
  $: title = titleText || kindText(translateWithId, ids?.[0]);
  $: subtitle = subtitleText || kindText(translateWithId, ids?.[1]);
  $: retry = kind === "error";
</script>

<div
  class:bx--empty-state={true}
  class:bx--empty-state--sm={size === "sm"}
  {...$$restProps}
>
  {#if $$slots.illustration}
    <div class:bx--empty-state__illustration={true} aria-hidden="true">
      <slot name="illustration" />
    </div>
  {/if}
  {#if title || $$slots.titleChildren}
    <svelte:element this={headingTag} class:bx--empty-state__title={true}>
      <slot name="titleChildren">{title}</slot>
    </svelte:element>
  {/if}
  {#if subtitle || $$slots.subtitleChildren}
    <p class:bx--empty-state__subtitle={true}>
      <slot name="subtitleChildren">{subtitle}</slot>
    </p>
  {/if}
  {#if $$slots.default || retry}
    <div class:bx--empty-state__actions={true}>
      <slot>
        {#if retry}
          <Button
            kind="tertiary"
            size={size === "sm" ? "small" : undefined}
            on:click={() => dispatch("retry")}
          >
            {retryText}
          </Button>
        {/if}
      </slot>
    </div>
  {/if}
</div>
