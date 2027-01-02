<script>
  import Flag from "../Flag/Flag.svelte";
  import { getLocaleContext } from "../utils/locale-context.js";

  const localeContext = getLocaleContext();

  /**
   * One option row of an `IntlPicker`: the name, then what the source knows
   * about the code. A row asks the source for it, so only rows that are
   * rendered pay for it.
   */

  /** @type {"timeZone" | "language" | "region"} */
  export let kind;

  /** @type {{ detail: (id: string) => any; place?: (id: string, query: string) => any }} */
  export let source;

  /** @type {{ id: string; text: string }} */
  export let item;

  /**
   * The locale the names are written in.
   * @type {string | undefined}
   */
  export let locale = undefined;

  /** @type {"flag" | "badge" | "none"} */
  export let flag = "none";

  /**
   * @type {((code: string) => { readonly code: string; readonly body: string } | undefined) | undefined}
   */
  export let getFlag = undefined;

  /** What the user typed to find the row. */
  export let query = "";

  /** Show a zone's country and other city on a second line. */
  export let twoLine = false;

  /** What the row of the browser's own zone says, with `twoLine`. */
  export let ownZoneText = "";

  $: effectiveLocale = locale ?? $localeContext.locale ?? "en";
  $: detail = source.detail(item.id);
  $: place = source.place?.(item.id, query);
  // The city that was typed, since the row has another city's name.
  $: placeText = place
    ? [place.otherCity, place.country].filter(Boolean).join(", ")
    : "";
  $: secondary =
    kind === "timeZone"
      ? place?.otherCity
        ? placeText
        : detail.name
      : kind === "language"
        ? detail.endonym
        : detail.nativeName;
  $: trailing =
    kind === "timeZone"
      ? detail.offsetText
      : kind === "language"
        ? item.id
        : "";
</script>

{#if twoLine && place}
  <span
    class:bx--intl-picker__option={true}
    class:bx--intl-picker__option--two-line={true}
  >
    <span class:bx--intl-picker__lines={true}>
      <span class:bx--intl-picker__text={true}>{item.text}</span>
      <span class:bx--intl-picker__line={true} lang={effectiveLocale}>
        {placeText || detail.name}{#if place.own && ownZoneText}. {ownZoneText}{/if}
      </span>
    </span>
    <span class:bx--intl-picker__lines={true}>
      <bdi>{place.time}</bdi>
      <span class:bx--intl-picker__line={true}
        ><bdi dir="ltr">{place.offsetText}</bdi></span
      >
    </span>
  </span>
{:else}
  <span class:bx--intl-picker__option={true}>
    {#if kind === "region" && flag === "flag"}
      <!-- Where no flag is drawn, or none is loaded yet, `Flag` draws a box of
         the same size, so the names line up. -->
      <Flag flag={getFlag?.(item.id)} code={getFlag ? item.id : ""} />
    {:else if kind === "region" && flag === "badge"}
      <!-- 24 is the smallest box that shows its code: a box at 20 is empty,
         with the code in its `title`. -->
      <Flag code={item.id} size={24} />
    {/if}
    <span
      class:bx--intl-picker__text={true}
      lang={kind === "timeZone" ? undefined : effectiveLocale}>{item.text}</span
    >
    {#if secondary}
      <span
        class:bx--intl-picker__secondary={true}
        lang={kind === "language"
          ? item.id
          : kind === "timeZone"
            ? effectiveLocale
            : detail.nativeLang || undefined}
        dir={kind === "timeZone" ? undefined : detail.dir}>{secondary}</span
      >
    {/if}
    {#if trailing}
      <!-- The offset or tag reads left to right in any page. Its own span
         follows the page, so the margin that pushes it to the end does too. -->
      <span
        class:bx--intl-picker__trailing={true}
        aria-hidden={kind === "language" ? "true" : undefined}
        ><bdi dir="ltr">{trailing}</bdi></span
      >
    {/if}
  </span>
{/if}
