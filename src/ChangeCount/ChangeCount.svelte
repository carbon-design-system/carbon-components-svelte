<script>
  /**
   * @restProps {span}
   * @slot {{}} - A word for when no line changed, such as "Renamed" or "Binary"
   */

  /** Specify the number of lines that were added */
  export let added = 0;

  /** Specify the number of lines that were removed */
  export let removed = 0;

  /**
   * Set to `true` in a list, so that the lines added and the lines removed
   * each have a column with room for four digits.
   */
  export let alignColumns = false;

  /** @type {(added: number, removed: number, locale?: string) => string} */
  const defaultCountText = (added, removed, locale) =>
    [
      added > 0 ? `${added.toLocaleString(locale)} added` : "",
      removed > 0 ? `${removed.toLocaleString(locale)} removed` : "",
    ]
      .filter(Boolean)
      .join(", ");

  /**
   * Specify what screen readers hear in place of the signs and numbers.
   * `locale` is the one of `setLocaleContext`.
   * @type {(added: number, removed: number, locale?: string) => string}
   */
  export let countText = defaultCountText;

  import { getLocaleContext } from "../utils/locale-context.js";

  const localeContext = getLocaleContext();
</script>

<span
  class:bx--change-count={true}
  class:bx--change-count--columns={alignColumns}
  {...$$restProps}
>
  {#if added > 0 || removed > 0}
    <span class:bx--visually-hidden={true}
      >{countText(added, removed, $localeContext.locale)}</span
    >
    <!-- In a right-to-left page, a sign would move behind its number. -->
    <span class:bx--change-count__lines={true} aria-hidden="true" dir="ltr">
      {#if added > 0 || alignColumns}
        <span class:bx--change-count__added={true}
          >{added > 0
            ? `+${added.toLocaleString($localeContext.locale)}`
            : ""}</span
        >
      {/if}
      {#if removed > 0 || alignColumns}
        <span class:bx--change-count__removed={true}
          >{removed > 0
            ? `−${removed.toLocaleString($localeContext.locale)}`
            : ""}</span
        >
      {/if}
    </span>
  {:else}
    <slot />
  {/if}
</span>
