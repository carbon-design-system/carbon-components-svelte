<script>
  /**
   * A field for choosing an IANA time zone, from the zones the browser knows.
   * @restProps {input}
   * @slot {{}} labelChildren
   * @event change
   * @type {object}
   * @property {string} value - The IANA name, such as `"America/Los_Angeles"`.
   * @property {string} label - The city shown in the field.
   * @property {string} city
   * @property {string} area - The IANA area, such as `"America"`.
   * @property {string} name - The generic name in the UI locale, such as "Pacific Time". Empty where the engine has none.
   * @property {number} offset - Minutes east of UTC at `date`.
   * @property {string} offsetText - The offset as "UTC-08:00".
   * @property {boolean} observesDst - Whether the offset differs between January and July.
   * @property {boolean} dst - Whether `date` falls in daylight time.
   * @property {any} metadata - What `metadata` returned for the zone.
   * @event {null} clear
   */

  /**
   * @event open
   * @type {object}
   * @property {"click" | "keydown" | "input" | "programmatic"} trigger
   */

  /**
   * @event close
   * @type {object}
   * @property {"escape-key" | "outside-click" | "select"} trigger
   */

  /**
   * The IANA name of the chosen zone. `""` for none.
   * An alias the engine spells differently, such as "Asia/Kolkata" for
   * "Asia/Calcutta", still selects its zone, and `value` keeps the spelling it
   * was given until the user chooses another.
   * @type {string}
   * @bindable writable
   */
  export let value = "";

  /**
   * Specify the locale the names are written in.
   * The city is always the IANA name, which has no translation in `Intl`.
   * Changing it at runtime renames the field and the menu. English when
   * unset.
   * @type {string | undefined}
   */
  export let locale = undefined;

  /**
   * Limit the list to these IANA names, in this order, instead of every zone
   * the engine knows. A name the engine rejects is dropped. Also the list on
   * an engine without `Intl.supportedValuesOf`, where the default holds only
   * UTC and the browser's own zone.
   * @type {ReadonlyArray<string> | undefined}
   */
  export let values = undefined;

  /**
   * Set to `true` to fill an empty `value` with the browser's zone once the
   * field has mounted. Never runs on the server, so the server's zone cannot
   * leak into the page. No `change` event fires for it.
   */
  export let detect = false;

  /**
   * Read each zone's offset at this instant, which decides whether it is in
   * daylight time. Left unset, offsets follow the clock and refresh each
   * minute, from mount: the server render reads no clock, so its rows show
   * no offset.
   * @type {Date | undefined}
   */
  export let date = undefined;

  /**
   * Set to `true` to show the offset at `date` after the city, "Berlin,
   * UTC+1", and to give each row of the menu the country and the time there.
   * The time is the one at `date` too, or now without it.
   */
  export let showOffset = false;

  /** Specify what the row of the browser's own zone says, with `showOffset` */
  export let ownZoneText = "Your time zone";

  /**
   * Name the areas over the zones. `label` is the name in the UI locale, such
   * as "Americas", or in English where the browser has none: Chrome for every
   * area, other browsers for "Atlantic", "Indian" and "Arctic". Without
   * `groupText`, the list has no headings when one of its areas has no name
   * in the UI locale.
   * @type {((area: string, label: string) => string) | undefined}
   */
  export let groupText = undefined;

  /**
   * Add to the `change` event's detail.
   * @type {((value: string) => any) | undefined}
   */
  export let metadata = undefined;

  /** Specify the label text */
  export let labelText = "";

  /** Set to `true` to visually hide the label text */
  export let hideLabel = false;

  /** Specify the placeholder text */
  export let placeholder = "Select a time zone";

  /** Specify the helper text */
  export let helperText = "";

  /** Set to `true` to indicate an invalid state */
  export let invalid = false;

  /** Specify the invalid state text */
  export let invalidText = "";

  /** Set to `true` to indicate a warning state */
  export let warn = false;

  /** Specify the warning state text */
  export let warnText = "";

  /** Set to `true` to disable the field */
  export let disabled = false;

  /** Set to `true` to use the read-only variant */
  export let readonly = false;

  /** Set to `true` to require a value */
  export let required = false;

  /**
   * Set the size of the field.
   * @type {"xs" | "sm" | "md" | "lg" | "xl" | undefined}
   */
  export let size = undefined;

  /**
   * Set to `true` to open the menu.
   * @bindable writable
   */
  export let open = false;

  /**
   * Specify the direction of the menu.
   * @type {"bottom" | "top"}
   */
  export let direction = "bottom";

  /**
   * Set to `true` to always render the menu in a portal, or `false` to keep
   * it in place. Left unset, the menu moves to a portal inside a Modal.
   * @type {boolean | undefined}
   */
  export let portalMenu = undefined;

  /** Specify the message shown when nothing matches the query */
  export let emptyText = "No results";

  /**
   * Build the message announced to screen readers as typing changes the
   * number of matches. `locale` is the one of this component or of
   * `setLocaleContext`.
   * @type {(count: number, locale?: string) => string}
   */
  export let filterResultsText = function filterResultsText(count, locale) {
    return count === 0
      ? "No results"
      : `${count.toLocaleString(locale)} result${count === 1 ? "" : "s"} available`;
  };

  /**
   * Specify a name attribute. A hidden input carries it with the IANA name,
   * since the visible field holds the city.
   * @type {string | undefined}
   */
  export let name = undefined;

  /**
   * Set an id for the field.
   */
  export let id = useId("timezone-picker");

  /**
   * Obtain a reference to the input element.
   * @bindable readonly
   * @type {null | HTMLInputElement}
   */
  export let ref = null;

  import { onMount } from "svelte";
  import IntlPicker from "../IntlPicker/IntlPicker.svelte";
  import { useId } from "../utils/id-scope.js";
  import { regionName } from "../utils/intl-display-names.js";
  import { createTimeZoneSource } from "../utils/intl-time-zones.js";
  import { getLocaleContext } from "../utils/locale-context.js";

  const localeContext = getLocaleContext();

  // The server and the first client paint read no clock, so both render the
  // same rows. Offsets arrive with the source built on mount.
  let mounted = false;
  onMount(() => {
    mounted = true;
  });

  let sourceKey = "";
  let prevGroupText = groupText;
  /** @type {import("../utils/intl-time-zones.js").TimeZoneSource} */
  let source;
  $: effectiveLocale = locale ?? $localeContext.locale ?? "en";
  $: rebuild(
    effectiveLocale,
    values,
    mounted ? date : (date ?? null),
    groupText,
    showOffset,
  );

  /**
   * A new source for a change that matters. A `values` array or a `date` that
   * is new but equal changes nothing, so a parent that rebuilds them on every
   * render does not rebuild the list.
   * @param {string} nextLocale
   * @param {ReadonlyArray<string> | undefined} nextValues
   * @param {Date | null | undefined} nextDate `null` until mount.
   * @param {typeof groupText} nextGroupText
   * @param {boolean} nextShowOffset
   */
  function rebuild(
    nextLocale,
    nextValues,
    nextDate,
    nextGroupText,
    nextShowOffset,
  ) {
    const key = `${nextShowOffset}\n${nextLocale}\n${nextValues ? nextValues.join("\n") : ""}\n${nextDate === null ? "pending" : nextDate ? nextDate.getTime() : ""}`;
    if (key === sourceKey && nextGroupText === prevGroupText) return;
    sourceKey = key;
    prevGroupText = nextGroupText;
    source = createTimeZoneSource({
      locale: nextLocale,
      values: nextValues,
      date: nextDate,
      groupText: nextGroupText,
      regionName: (code) => regionName(nextLocale, code),
      showOffset: nextShowOffset,
    });
  }

  $: fieldProps = {
    ...$$restProps,
    kind: /** @type {const} */ ("timeZone"),
    source,
    locale: effectiveLocale,
    detect,
    metadata,
    twoLine: showOffset,
    ownZoneText,
    labelText,
    hideLabel,
    placeholder,
    helperText,
    invalid,
    invalidText,
    warn,
    warnText,
    disabled,
    readonly,
    required,
    size,
    direction,
    portalMenu,
    emptyText,
    filterResultsText: (/** @type {number} */ count) =>
      filterResultsText(count, locale ?? $localeContext.locale),
    name,
    id,
  };
</script>

{#if $$slots.labelChildren}
  <IntlPicker
    {...fieldProps}
    bind:value
    bind:open
    bind:ref
    on:change
    on:clear
    on:open
    on:close
    on:focus
    on:blur
    on:keydown
    on:keyup
    on:paste
  >
    <svelte:fragment slot="labelChildren">
      <slot name="labelChildren" />
    </svelte:fragment>
  </IntlPicker>
{:else}
  <IntlPicker
    {...fieldProps}
    bind:value
    bind:open
    bind:ref
    on:change
    on:clear
    on:open
    on:close
    on:focus
    on:blur
    on:keydown
    on:keyup
    on:paste
  />
{/if}
