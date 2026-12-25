<script>
  /**
   * @typedef {object} EmptyStateSuggestion
   * @property {string | number} id - Unique in the list
   * @property {string} [label] - What the press does, such as "Without"
   * @property {string} value - What it does that to, such as the filter to leave out
   * @property {number} [count] - How many results there are then
   */

  /** @typedef {"oneResult" | "results"} EmptyStateTranslationId */

  /**
   * @typedef {object} EmptyStateTranslationParams
   * @property {number} count - How many results there are
   */

  /**
   * @event {EmptyStateSuggestion} select - The suggestion that was pressed
   * @restProps {div}
   * @slot {{}} - Actions, such as buttons, under the subtitle.
   * @slot {{}} illustration - Decorative art above the title, hidden from assistive technology. Use a pictogram; it draws at 64px, or 48px at `size="sm"`. An icon draws at its own size, so give it `size={32}`.
   * @slot {{}} titleChildren
   * @slot {{}} subtitleChildren
   */

  /**
   * Specify the title.
   * Alternatively, use the named slot "titleChildren".
   */
  export let titleText = "";

  /**
   * Specify one or two short lines under the title.
   * Alternatively, use the named slot "subtitleChildren", such as for a link.
   */
  export let subtitleText = "";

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
        formatCount(params.count, locale),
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

  import { createEventDispatcher, getContext } from "svelte";
  import { getTranslateContext } from "../utils/translate-context.js";

  const dispatch = createEventDispatcher();
  const translate = getTranslateContext();

  /** @type {Record<EmptyStateTranslationId, string>} */
  const defaultTranslations = {
    [translationIds.oneResult]: "1 result",
    [translationIds.results]: "{count} results",
  };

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
  $: rows = suggestions.map((suggestion) => ({
    suggestion,
    ...describeCount(suggestion.count, resultsText, translateWithId, locale),
  }));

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
        translate(count === 1 ? "oneResult" : "results", { count }),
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
  {#if titleText || $$slots.titleChildren}
    <svelte:element this={headingTag} class:bx--empty-state__title={true}>
      <slot name="titleChildren">{titleText}</slot>
    </svelte:element>
  {/if}
  {#if subtitleText || $$slots.subtitleChildren}
    <p class:bx--empty-state__subtitle={true}>
      <slot name="subtitleChildren">{subtitleText}</slot>
    </p>
  {/if}
  {#if rows.length > 0}
    <ul class:bx--empty-state__suggestions={true}>
      {#each rows as { suggestion, number, results } (suggestion.id)}
        <li>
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
  {#if $$slots.default}
    <div class:bx--empty-state__actions={true}>
      <slot />
    </div>
  {/if}
</div>
