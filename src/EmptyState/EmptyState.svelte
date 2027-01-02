<script>
  /**
   * @typedef {object} EmptyStateSuggestion
   * @property {string | number} id - Unique in the list
   * @property {string} [label] - What the press does, such as "Without"
   * @property {string} value - What it does that to, such as the filter to leave out
   * @property {number} [count] - How many results there are then
   */

  /** @typedef {"oneResult" | "results" | "errorTitle" | "errorSubtitle" | "permissionTitle" | "permissionSubtitle" | "notFoundTitle" | "notFoundSubtitle" | "noDataTitle" | "noDataSubtitle" | "offlineTitle" | "offlineSubtitle"} EmptyStateTranslationId */

  /**
   * @typedef {object} EmptyStateTranslationParams
   * @property {number} [count] - How many results there are
   * @property {string} [locale] - The locale to write `count` in
   */

  /**
   * @event {EmptyStateSuggestion} select - The suggestion that was pressed
   * @event {null} retry - Dispatched when the Retry button of `kind="error"` is clicked.
   * @restProps {div}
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
   * Align the content with the center, or with the start of the list it
   * takes the place of.
   * @type {"center" | "start"}
   */
  export let align = "center";

  /**
   * Specify ways out, such as the filters to leave out when nothing matches
   * all of them. Each is a button with the number of results it leads to.
   * @type {ReadonlyArray<EmptyStateSuggestion>}
   */
  export let suggestions = [];

  /**
   * Override the text of a number of results, such as "18 payments". It is
   * part of the name of a suggestion.
   * @type {((count: number) => string) | undefined}
   */
  export let resultsText = undefined;

  /**
   * Specify a BCP 47 locale for the numbers.
   * @type {string | undefined}
   */
  export let locale = undefined;

  /** Default translation ids */
  export const translationIds = /** @type {const} */ ({
    oneResult: "oneResult",
    results: "results",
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
   * Override the texts. Unset, it uses `setTranslateContext`, which receives
   * the same id and `params`, then English.
   * @type {(id: EmptyStateTranslationId, params: EmptyStateTranslationParams) => string}
   */
  export let translateWithId = function translateWithId(id, params) {
    return (
      translate?.(id, params) ??
      defaultTranslations[id].replace(
        "{count}",
        formatCount(params.count ?? 0, params.locale),
      )
    );
  };

  /**
   * Specify the heading level of the title, to fit the page outline.
   * Inside a `Section`, defaults to one level below the section's heading;
   * otherwise to 3.
   * @type {1 | 2 | 3 | 4 | 5 | 6 | undefined}
   */
  export let headingLevel = undefined;

  import { createEventDispatcher, getContext, tick } from "svelte";
  import Button from "../Button/Button.svelte";
  import { focusIsFree, focusQuietly } from "../utils/focus.js";
  import { getLocaleContext } from "../utils/locale-context.js";
  import { getTranslateContext } from "../utils/translate-context.js";

  const localeContext = getLocaleContext();

  const dispatch = createEventDispatcher();
  const translate = getTranslateContext();

  /** @type {Record<EmptyStateTranslationId, string>} */
  const defaultTranslations = {
    [translationIds.oneResult]: "1 result",
    [translationIds.results]: "{count} results",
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
   * @param {typeof translateWithId} translate
   * @param {EmptyStateTranslationId | undefined} id
   */
  function kindText(translate, id) {
    if (!id) return "";
    return translate?.(id, {}) ?? defaultTranslations[id];
  }

  /**
   * @param {number} count
   * @param {string | undefined} locale
   */
  const formatCount = (count, locale) =>
    count.toLocaleString(locale ?? "en-US");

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
  $: effectiveLocale = locale ?? $localeContext.locale;
  $: rows = suggestions.map((suggestion) => ({
    suggestion,
    ...describeCount(
      suggestion.count,
      resultsText,
      translateWithId,
      effectiveLocale,
    ),
  }));

  /**
   * A press on Retry or on a suggestion often removes its button, at once or
   * after a request. Focus then goes to the closest element that is left.
   * @param {HTMLElement} node - The element around the button
   * @param {boolean} isOwn - Whether the button isn't one of the page
   */
  function keepFocus(node, isOwn) {
    let enabled = isOwn;
    /** @type {HTMLElement[]} */
    let around = [];

    function onClick() {
      around = [];
      let parent = enabled ? node.parentElement : null;
      while (parent && parent !== document.body) {
        around.push(parent);
        parent = parent.parentElement;
      }
    }

    function onFocusOut() {
      // Chrome also fires it for a button that leaves the page.
      queueMicrotask(() => {
        if (node.isConnected && !node.contains(document.activeElement))
          around = [];
      });
    }

    // Capture: the button can be gone by the time its own click gets here.
    node.addEventListener("click", onClick, true);
    node.addEventListener("focusout", onFocusOut);
    return {
      /** @param {boolean} next */
      update(next) {
        enabled = next;
      },
      destroy() {
        node.removeEventListener("click", onClick, true);
        node.removeEventListener("focusout", onFocusOut);
        if (around.length > 0) tick().then(() => focusClosest(around));
      },
    };
  }

  /** @param {HTMLElement[]} elements */
  function focusClosest(elements) {
    const target = elements.find((element) => element.isConnected);
    if (!target || !focusIsFree(null)) return;
    if (!target.hasAttribute("tabindex")) {
      target.tabIndex = -1;
      target.addEventListener(
        "blur",
        () => target.removeAttribute("tabindex"),
        { once: true },
      );
    }
    focusQuietly(target, { preventScroll: true });
  }

  /**
   * @param {number | undefined} count
   * @param {typeof resultsText} textOf
   * @param {typeof translateWithId} translate
   * @param {string | undefined} locale
   */
  function describeCount(count, textOf, translate, locale) {
    if (count === undefined) return { number: "", results: "" };
    return {
      number: formatCount(count, locale),
      results:
        textOf?.(count) ??
        translate(count === 1 ? "oneResult" : "results", { count, locale }),
    };
  }
</script>

<div
  class:bx--empty-state={true}
  class:bx--empty-state--sm={size === "sm"}
  class:bx--empty-state--start={align === "start"}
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
  {#if rows.length > 0}
    <ul class:bx--empty-state__suggestions={true}>
      {#each rows as { suggestion, number, results } (suggestion.id)}
        <li use:keepFocus={true}>
          <button
            type="button"
            class:bx--empty-state__suggestion={true}
            on:click={() => dispatch("select", suggestion)}
          >
            <span class:bx--empty-state__suggestion-text={true}
              >{#if suggestion.label}{suggestion.label}{" "}{/if}<strong
                ><bdi>{suggestion.value}</bdi></strong
              >{#if results}<span class:bx--visually-hidden={true}
                  >, {results}</span
                >{/if}</span
            >
            {#if number}
              <span
                class:bx--empty-state__suggestion-count={true}
                aria-hidden="true">{number}</span
              >
            {/if}
          </button>
        </li>
      {/each}
    </ul>
  {/if}
  {#if $$slots.default || retry}
    <div class:bx--empty-state__actions={true} use:keepFocus={!$$slots.default}>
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
