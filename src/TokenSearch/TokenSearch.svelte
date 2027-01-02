<script>
  /**
   * @typedef {import("../DataTable/column-filters.js").DataTableFilter} DataTableFilter
   * @typedef {"unknownFilter" | "unknownValue" | "missingValue" | "notNumber" | "notDate" | "commaIsOr" | "didYouMean" | "filterNames" | "today" | "yesterday" | "last7Days" | "last30Days" | "searchedWords" | "readAs" | "oneResult" | "results" | "columnFilter" | "filterContains" | "filterFrom" | "filterUpTo" | "filterRange" | "filterMore" | "filterNot" | "filterBlank"} TokenSearchTranslationId
   */

  /**
   * @typedef {object} TokenSearchTranslationParams
   * @property {string} [name] - Name of the filter
   * @property {string} [value] - What isn't understood, or the filter's values as text
   * @property {string} [fix] - The correction
   * @property {string} [from]
   * @property {string} [to]
   * @property {string} [filters] - Every filter, as text
   * @property {string} [results] - The number of results, as text
   * @property {number} [count]
   * @property {string} [locale] - The locale to write `count` in
   */

  /**
   * @event {{ value: string; filters: ReadonlyArray<DataTableFilter>; query: string }} change - After each change of the text
   * @event {string} search - The text, on Enter
   * @event {null} clear
   * @restProps {input}
   */

  /**
   * Specify what people can filter by: the facets of a FilterPanel.
   * @type {ReadonlyArray<import("../FilterPanel/filter-model.js").Facet>}
   */
  export let facets = [];

  /**
   * The filters in the text. Set them, as from a FilterPanel, and the text
   * follows.
   * @type {ReadonlyArray<DataTableFilter>}
   * @bindable writable
   */
  export let filters = [];

  /**
   * The text, such as `status:held amount:50.. printer`.
   * @type {string}
   * @bindable writable
   */
  export let value = "";

  /**
   * The words that are no filter, to search with.
   * @type {string}
   * @bindable readonly
   */
  export let query = "";

  /**
   * Specify the number of results by facet and value, shown beside each
   * suggested value. `facetCounts` works them out.
   * @type {import("../FilterPanel/filter-model.js").FacetCounts | undefined}
   */
  export let counts = undefined;

  /**
   * Specify the number of results, for the sentence below the field.
   * @type {number | undefined}
   */
  export let resultCount = undefined;

  /**
   * Override the text of a number of results, such as "18 services".
   * @type {((count: number) => string) | undefined}
   */
  export let resultsText = undefined;

  /** Set to `true` to leave out the sentence that says how the text was read */
  export let hideReading = false;

  /** Specify the largest number of suggestions */
  export let limit = 8;

  /**
   * Specify the size of the field.
   * @type {"xs" | "sm" | "md" | "lg" | "xl" | undefined}
   */
  export let size = undefined;

  /** Specify the label text */
  export let labelText = "";

  /** Set to `true` to visually hide the label text */
  export let hideLabel = false;

  /** Specify the placeholder text */
  export let placeholder = "Search...";

  /** Set to `true` to disable the field */
  export let disabled = false;

  /** Set to `true` to use the read-only variant */
  export let readonly = false;

  /**
   * Whether the menu is open. It holds the suggestions and, in a flush
   * ActionBar, what is wrong with the text.
   * @type {boolean}
   * @bindable readonly
   */
  export let open = false;

  /**
   * Specify a BCP 47 locale for the numbers.
   * @type {string | undefined}
   */
  export let locale = undefined;

  /** Default translation ids */
  export const translationIds = /** @type {const} */ ({
    unknownFilter: "unknownFilter",
    unknownValue: "unknownValue",
    missingValue: "missingValue",
    notNumber: "notNumber",
    notDate: "notDate",
    commaIsOr: "commaIsOr",
    didYouMean: "didYouMean",
    filterNames: "filterNames",
    today: "today",
    yesterday: "yesterday",
    last7Days: "last7Days",
    last30Days: "last30Days",
    searchedWords: "searchedWords",
    readAs: "readAs",
    oneResult: "oneResult",
    results: "results",
    columnFilter: "columnFilter",
    filterContains: "filterContains",
    filterFrom: "filterFrom",
    filterUpTo: "filterUpTo",
    filterRange: "filterRange",
    filterMore: "filterMore",
    filterNot: "filterNot",
    filterBlank: "filterBlank",
  });

  /**
   * Override the texts. Unset, it uses `setTranslateContext`, which receives
   * the same id and `params`, then English.
   * @type {(id: TokenSearchTranslationId, params: TokenSearchTranslationParams) => string}
   */
  export let translateWithId = function translateWithId(id, params) {
    return (
      translate?.(id, params) ??
      defaultTranslations[id].replace(/\{(\w+)\}/g, (_, key) => {
        const value =
          params[/** @type {keyof TokenSearchTranslationParams} */ (key)];
        return typeof value === "number"
          ? value.toLocaleString(params.locale ?? "en-US")
          : (value ?? "");
      })
    );
  };

  /** Set an id for the input */
  export let id = useId("token-search");

  /**
   * Obtain a reference to the input HTML element.
   * @type {null | HTMLInputElement}
   * @bindable readonly
   */
  export let ref = null;

  import { createEventDispatcher, getContext, onMount, tick } from "svelte";
  import { readable, writable } from "svelte/store";
  import { facetFilterText } from "../FilterPanel/facet-filter-text.js";
  import Kbd from "../Kbd/Kbd.svelte";
  import { createStatusAnnouncer } from "../ListBox/menu-status.js";
  import FloatingPortal from "../Portal/FloatingPortal.svelte";
  import Search from "../Search/Search.svelte";
  import { debounce } from "../utils/debounce.js";
  import { deepEqual } from "../utils/deep-equal.js";
  import { joinDescribedBy } from "../utils/field-status.js";
  import { useId } from "../utils/id-scope.js";
  import { isImeComposition } from "../utils/ime-composition.js";
  import { getLocaleContext } from "../utils/locale-context.js";
  import { createOptionListNavigator } from "../utils/option-list-navigator.js";
  import { observeResize } from "../utils/shared-observer.js";
  import { normalizeSearchSize } from "../utils/size-aliases.js";
  import { getTranslateContext } from "../utils/translate-context.js";
  import { insertSuggestion, suggestAt } from "./token-suggest.js";
  import { facetWords, formatText, parseText } from "./token-text.js";

  const localeContext = getLocaleContext();

  const dispatch = createEventDispatcher();
  const translate = getTranslateContext();
  /** A flush bar has no room below the field, so its menu has the messages. */
  /** @type {import("svelte/store").Readable<boolean>} */
  const hasMenuMessages =
    getContext("carbon:ActionBar")?.edgeToEdge ?? readable(false);

  /** @type {Record<TokenSearchTranslationId, string>} */
  const defaultTranslations = {
    [translationIds.unknownFilter]: "There is no filter “{name}”.",
    [translationIds.unknownValue]: "{name} has no “{value}”.",
    [translationIds.missingValue]: "{name} needs a value.",
    [translationIds.notNumber]: "Write {name} as 10..50, 10.. or ..50.",
    [translationIds.notDate]:
      "Write {name} as 2026-12-18 or 2026-12-01..2026-12-18.",
    [translationIds.commaIsOr]: "A comma means “or”.",
    [translationIds.didYouMean]: "Did you mean {fix}?",
    [translationIds.filterNames]: "Filters",
    [translationIds.today]: "Today",
    [translationIds.yesterday]: "Yesterday",
    [translationIds.last7Days]: "Last 7 days",
    [translationIds.last30Days]: "Last 30 days",
    [translationIds.searchedWords]: "“{value}”",
    [translationIds.readAs]: "{filters}: {results}",
    [translationIds.oneResult]: "1 result",
    [translationIds.results]: "{count} results",
    [translationIds.columnFilter]: "{name}: {value}",
    [translationIds.filterContains]: "contains “{value}”",
    [translationIds.filterFrom]: "from {from}",
    [translationIds.filterUpTo]: "up to {to}",
    [translationIds.filterRange]: "{from} to {to}",
    [translationIds.filterMore]: "{value} and {count} more",
    [translationIds.filterNot]: "not {value}",
    [translationIds.filterBlank]: "blank",
  };

  const MAX_NAMED_VALUES = 3;
  /** Several letters in a row are one announcement. */
  const ANNOUNCE_DELAY = 800;

  /** The text and the filters that belong together. */
  let known = {
    value: /** @type {string | undefined} */ (undefined),
    filters: /** @type {ReadonlyArray<DataTableFilter>} */ ([]),
    words:
      /** @type {ReadonlyArray<import("./token-text.js").FacetWords>} */ ([]),
  };
  let parsed = parseText("", []);

  // Without focus there is no caret, and every mistake shows.
  /** @type {number | null} */
  let caret = null;
  let wanted = false;
  let typed = false;

  $: effectiveLocale = locale ?? $localeContext.locale;
  $: words = facetWords(facets);
  $: sync(value, filters, words);
  $: if (query !== parsed.query) query = parsed.query;

  /**
   * The text wins when both changed, as with a `value` set from the start.
   * @param {string} text
   * @param {ReadonlyArray<DataTableFilter>} nextFilters
   * @param {ReadonlyArray<import("./token-text.js").FacetWords>} words
   */
  function sync(text, nextFilters, words) {
    const isSameText =
      text === known.value || (known.value === undefined && text === "");
    const isSameFilters = deepEqual(nextFilters, known.filters);
    if (isSameText && !isSameFilters) {
      value = formatText(words, nextFilters, parsed.query);
      parsed = parseText(value, words);
      known = { value, filters: copyOf(nextFilters), words };
      return;
    }
    if (isSameText && words === known.words) return;
    parsed = parseText(text, words);
    // A filter that has no facet isn't in the text, and stays.
    const others = nextFilters.filter(
      ({ key }) => !words.some(({ facet }) => facet.key === key),
    );
    const next = [...parsed.filters, ...others];
    if (!deepEqual(next, nextFilters)) filters = next;
    known = { value: text, filters: copyOf(filters), words };
  }

  /**
   * An app may change the filters in place, which a kept reference would hide.
   * @param {ReadonlyArray<DataTableFilter>} filters
   */
  function copyOf(filters) {
    return filters.map((filter) => ({ ...filter, values: [...filter.values] }));
  }

  $: shownWords = words.filter(
    ({ facet }) => !facet.showWhen || facet.showWhen(filters),
  );
  $: suggestions =
    wanted && caret !== null && !disabled && !readonly
      ? suggestAt(value, caret, shownWords, {
          counts,
          limit,
          dateText: (id) => translateWithId(id, {}),
        })
      : null;
  // Between two words, a correction is more use than the name of each filter.
  $: hasOnlyNames = Boolean(suggestions?.isName && !suggestions.prefix);
  $: rows =
    hasOnlyNames && menuMistakes.length > 0 ? [] : withoutTyped(suggestions);
  $: menuId = `${id}-menu`;
  $: menuSize = normalizeSearchSize(size ?? "lg");

  /**
   * One row that says what is typed already has nothing to add.
   * @param {import("./token-suggest.js").Suggestions | null} found
   */
  function withoutTyped(found) {
    if (!found) return [];
    const { rows, prefix, isName } = found;
    const isTyped =
      rows.length === 1 && !isName && rows[0].word === prefix.toLowerCase();
    return isTyped ? [] : rows;
  }

  // A part isn't wrong while the caret is in it.
  $: isAtCaret = (
    /** @type {{ start: number; end: number }} */ { start, end },
  ) => caret !== null && caret >= start && caret <= end;
  $: mistakes = parsed.problems.filter((problem) => !isAtCaret(problem));
  $: hint = parsed.problems.find(
    (problem) =>
      isAtCaret(problem) &&
      (problem.code === "notNumber" || problem.code === "notDate"),
  );
  $: runs = splitRuns(value, parsed.parts, mistakes);
  $: reading = hideReading
    ? ""
    : describeReading(
        parsed,
        facets,
        resultCount,
        resultsText,
        translateWithId,
        effectiveLocale,
      );
  $: lineId = `${id}-line`;

  let dismissed = false;
  $: hasMessages = $hasMenuMessages && caret !== null && !dismissed;
  $: menuHint = hasMessages && hint;
  $: menuMistakes = hasMessages
    ? mistakes.map((mistake) => ({
        ...mistake,
        message: translateWithId(mistake.code, mistake),
        canFix: mistake.fix !== undefined && !readonly && !disabled,
      }))
    : [];
  $: fixes = menuMistakes.filter(({ canFix }) => canFix);
  $: hasOptions = rows.length > 0 || fixes.length > 0;
  $: open = hasOptions || menuMistakes.length > 0 || Boolean(menuHint);

  // Escape closes the menu until something else is wrong.
  $: problemKey = [...mistakes, hint]
    .map((problem) => problem && `${problem.code} ${problem.start}`)
    .join();
  $: if (problemKey !== undefined) dismissed = false;

  /**
   * The text cut around the correction, to show it in bold.
   * @param {string} text
   * @param {string} fix
   */
  function splitFix(text, fix) {
    const at = text.indexOf(fix);
    return at < 0
      ? [text, "", ""]
      : [text.slice(0, at), fix, text.slice(at + fix.length)];
  }

  /**
   * The text cut where a filter starts and ends.
   * @param {string} text
   * @param {ReadonlyArray<import("./token-text.js").TextPart>} parts
   * @param {ReadonlyArray<import("./token-text.js").TextProblem>} mistakes
   */
  function splitRuns(text, parts, mistakes) {
    let at = 0;
    const runs = parts.flatMap(({ start, end, known }) => {
      const from = at;
      at = end;
      const isWrong = mistakes.some((problem) => problem.start === start);
      return [
        {
          start: from,
          text: text.slice(from, start),
          isFilter: false,
          isWrong: false,
        },
        { start, text: text.slice(start, end), isFilter: known, isWrong },
      ];
    });
    return [
      ...runs,
      { start: at, text: text.slice(at), isFilter: false, isWrong: false },
    ].filter(({ text }) => text);
  }

  /**
   * @param {import("./token-text.js").ParsedText} parsed
   * @param {ReadonlyArray<import("../FilterPanel/filter-model.js").Facet>} facets
   * @param {number | undefined} count
   * @param {typeof resultsText} textOf
   * @param {typeof translateWithId} translate
   * @param {string | undefined} inLocale
   */
  function describeReading(
    { filters, query },
    facets,
    count,
    textOf,
    translate,
    inLocale,
  ) {
    if (filters.length === 0) return "";
    const texts = filters.map((filter) => {
      const facet = facets.find(({ key }) => key === filter.key);
      return translate("columnFilter", {
        name: facet?.label ?? filter.key,
        value: facetFilterText(filter, facet, translate, MAX_NAMED_VALUES),
      });
    });
    if (query) texts.push(translate("searchedWords", { value: query }));
    const all = texts.join("; ");
    if (count === undefined) return all;
    const results =
      textOf?.(count) ??
      translate(count === 1 ? "oneResult" : "results", {
        count,
        locale: inLocale,
      });
    return translate("readAs", { filters: all, results });
  }

  let statusText = "";
  let mounted = false;
  const announce = debounce(
    createStatusAnnouncer((text) => (statusText = text)),
    ANNOUNCE_DELAY,
  );
  $: message =
    mistakes
      .map((mistake) => translateWithId(mistake.code, mistake))
      .join(" ") || reading;
  $: if (mounted) announce(message);

  onMount(() => {
    mounted = true;
    document.addEventListener("selectionchange", handleMove);
    // A field that gets wider scrolls its text back without an event.
    const unobserve = ref ? observeResize(ref, alignLayer) : undefined;
    return () => {
      unobserve?.();
      document.removeEventListener("selectionchange", handleMove);
      announce.cancel();
    };
  });

  /** @type {null | HTMLDivElement} */
  let menuRef = null;
  /** @type {null | HTMLDivElement} */
  let layerRef = null;
  let layerPlaced = false;
  $: placeLayer(ref, layerRef);

  // The layer draws only what is behind the text. The text stays the input's
  // own, so the caret, the selection and an IME are the browser's.
  /**
   * @param {null | HTMLInputElement} input
   * @param {null | HTMLDivElement} layer
   */
  function placeLayer(input, layer) {
    if (!input?.parentElement || !layer) return;
    if (layer.parentElement === input.parentElement) return;
    input.parentElement.append(layer);
    layerPlaced = true;
  }

  $: if (runs) tick().then(alignLayer);

  /** @type {null | HTMLDivElement} */
  let layerTextRef = null;
  let offset = 0;

  // A text that overflows starts at the side of its own first letter, and
  // `scrollLeft` counts from there: a Hebrew text runs off to the left.
  function alignLayer() {
    if (!ref || !layerRef || !layerTextRef) return;
    const { paddingLeft, paddingRight } = getComputedStyle(layerRef);
    const space =
      layerRef.clientWidth -
      Number.parseFloat(paddingLeft) -
      Number.parseFloat(paddingRight);
    const over = layerTextRef.offsetWidth - space;
    const isRtl = over > 0 && layerTextRef.matches(":dir(rtl)");
    offset = (isRtl ? -over : 0) - ref.scrollLeft;
  }

  // The browser scrolls a field after the event that moved its caret.
  function alignSoon() {
    alignLayer();
    requestAnimationFrame(alignLayer);
  }

  const highlightedId = writable(/** @type {string | null} */ (null));
  const { moveActive, setPointerActive, getKeyboardActiveOption } =
    createOptionListNavigator({ getMenuRef: () => menuRef, highlightedId });
  $: if (!open) highlightedId.set(null);
  $: optionId = (/** @type {number} */ index) => `${id}-option-${index}`;
  // Tab takes the first row once a part of it is typed, or the first
  // correction once anything is. Before that it leaves the field, as it does
  // everywhere.
  $: tabIndex = Math.max(
    [...rows, ...fixes].findIndex(
      (_, index) => optionId(index) === $highlightedId,
    ),
    (rows.length === 0 ? typed : suggestions?.prefix) ? 0 : -1,
  );

  function readCaret() {
    if (!ref || ref.selectionStart !== ref.selectionEnd) return;
    caret = ref.selectionStart;
  }

  function handleInput() {
    wanted = true;
    typed = true;
    dismissed = false;
    highlightedId.set(null);
    readCaret();
    alignSoon();
    tick().then(dispatchChange);
  }

  function dispatchChange() {
    dispatch("change", { value, filters, query });
  }

  function handleFocus() {
    readCaret();
    caret ??= value.length;
    wanted = value === "";
    typed = false;
    dismissed = false;
    alignSoon();
  }

  function handleBlur() {
    caret = null;
    wanted = false;
    alignSoon();
  }

  function handleMove() {
    if (caret === null) return;
    readCaret();
    alignSoon();
  }

  /** @param {KeyboardEvent} event */
  function handleKeydown(event) {
    if (isImeComposition(event)) return;
    switch (event.key) {
      case "ArrowDown":
      case "ArrowUp":
        if (open) {
          event.preventDefault();
          moveActive(event.key === "ArrowDown" ? 1 : -1);
        } else if (event.key === "ArrowDown") {
          event.preventDefault();
          readCaret();
          wanted = true;
          dismissed = false;
        }
        break;
      case "Enter": {
        const option = open ? getKeyboardActiveOption() : null;
        if (option) {
          event.preventDefault();
          event.stopImmediatePropagation();
          option.click();
        } else wanted = false;
        break;
      }
      case "Tab":
        if (hasOptions && tabIndex >= 0 && !event.shiftKey) {
          event.preventDefault();
          if (tabIndex < rows.length) choose(rows[tabIndex]);
          else correct(fixes[tabIndex - rows.length].fix ?? "");
        }
        break;
      case "Escape":
        if (open) {
          // `Search` and the browser empty a search field on Escape.
          event.preventDefault();
          event.stopImmediatePropagation();
          wanted = false;
          dismissed = true;
        }
        break;
    }
  }

  /**
   * `execCommand` is the only edit that the browser can undo.
   * @param {HTMLInputElement} input
   * @param {number} start
   * @param {number} end
   * @param {string} text
   */
  function replaceText(input, start, end, text) {
    input.focus();
    input.setSelectionRange(start, end);
    const expected =
      input.value.slice(0, start) + text + input.value.slice(end);
    document.execCommand?.("insertText", false, text);
    if (input.value === expected) return;
    input.setRangeText(text, start, end, "end");
    input.dispatchEvent(new InputEvent("input", { bubbles: true }));
  }

  /** @param {import("./token-suggest.js").Suggestion} row */
  function choose(row) {
    if (!ref || !suggestions) return;
    const { start, end, isName } = suggestions;
    const { insert, caret: next } = insertSuggestion(value, suggestions, row);
    replaceText(ref, start, end, insert);
    ref.setSelectionRange(next, next);
    readCaret();
    // The values of a name come next.
    wanted = isName;
  }

  /** @param {string} text */
  function correct(text) {
    if (!ref) return;
    replaceText(ref, 0, ref.value.length, text);
    readCaret();
    wanted = false;
  }
</script>

<div
  class:bx--search-wrapper={true}
  class:bx--search-wrapper--text={mistakes.length > 0 ||
    Boolean(hint || reading)}
>
  <Search
    bind:value
    bind:ref
    {id}
    {size}
    {labelText}
    {hideLabel}
    {placeholder}
    {disabled}
    {readonly}
    searchClass="bx--token-search"
    dir="ltr"
    spellcheck="false"
    autocapitalize="off"
    role="combobox"
    tabindex={0}
    aria-autocomplete="list"
    aria-haspopup="listbox"
    aria-expanded={hasOptions}
    aria-controls={hasOptions ? menuId : undefined}
    aria-activedescendant={$highlightedId ?? undefined}
    aria-invalid={mistakes.length > 0 ? "true" : undefined}
    {...$$restProps}
    aria-describedby={joinDescribedBy(
      message || hint ? lineId : null,
      $$restProps["aria-describedby"],
    )}
    on:search
    on:clear
    on:clear={() => tick().then(dispatchChange)}
    on:input
    on:input={handleInput}
    on:focus
    on:focus={handleFocus}
    on:blur
    on:blur={handleBlur}
    on:keydown
    on:keydown={handleKeydown}
    on:keyup
    on:keyup={handleMove}
    on:paste
  />
  <div
    bind:this={layerRef}
    hidden={!layerPlaced}
    aria-hidden="true"
    dir="ltr"
    class:bx--token-search__layer={true}
  >
    <div
      bind:this={layerTextRef}
      dir="auto"
      class:bx--token-search__text={true}
      style:transform={offset ? `translateX(${offset}px)` : undefined}
    >
      {#each runs as { text, isFilter, isWrong, start } (start)}<span
          class:bx--token-search__filter={isFilter}
          class:bx--token-search__mistake={isWrong}>{text}</span
        >{/each}
    </div>
  </div>
  <div
    id={lineId}
    class:bx--token-search__line={true}
    class:bx--token-search__line--disabled={disabled}
  >
    {#each mistakes as mistake (mistake.start)}
      <p class:bx--token-search__problem={true}>
        <span>{translateWithId(mistake.code, mistake)}</span>
        {#if mistake.fix !== undefined && !readonly && !disabled}
          <button
            type="button"
            class:bx--token-search__fix={true}
            on:click={() => correct(mistake.fix ?? "")}
            >{translateWithId("didYouMean", { fix: mistake.fixName })}</button
          >
        {/if}
      </p>
    {/each}
    {#if hint}
      <p>{translateWithId(hint.code, hint)}</p>
    {:else if reading}
      <p>{reading}</p>
    {/if}
  </div>
  <span role="status" class:bx--visually-hidden={true}>{statusText}</span>
</div>
{#if open && ref}
  <FloatingPortal anchor={ref?.parentElement ?? null} direction="bottom" {open}>
    <div
      bind:this={menuRef}
      id={menuId}
      role={hasOptions ? "listbox" : undefined}
      tabindex="-1"
      aria-label={hasOptions
        ? suggestions?.name || translateWithId("filterNames", {})
        : undefined}
      class="bx--search-menu__menu bx--search-menu__menu--{menuSize} bx--token-search__menu"
      on:mousedown|preventDefault
    >
      {#each rows as row, index (row.id)}
        <!-- svelte-ignore a11y-click-events-have-key-events -->
        <div
          id={optionId(index)}
          role="option"
          tabindex="-1"
          aria-selected={$highlightedId === optionId(index)}
          class:bx--search-menu-item={true}
          class:bx--search-menu-item--highlighted={$highlightedId ===
            optionId(index)}
          class:bx--token-search__option--none={row.count === 0}
          on:click={() => choose(row)}
          on:mouseenter={() => setPointerActive(optionId(index))}
          on:mouseleave={() => setPointerActive(null)}
        >
          <span class:bx--token-search__label={true}
            >{#if row.hit}{row.label.slice(0, row.hit[0])}<strong
                >{row.label.slice(...row.hit)}</strong
              >{row.label.slice(row.hit[1])}{:else}{row.label}{/if}</span
          >
          <bdi class:bx--token-search__word={true}>{row.word}</bdi>
          {#if index === tabIndex}
            <Kbd size="sm" shortcut="Tab" aria-hidden="true" />
          {/if}
          {#if row.count !== undefined}
            <bdi class:bx--token-search__count={true}
              >{row.count.toLocaleString(effectiveLocale ?? "en-US")}</bdi
            >
          {/if}
        </div>
      {/each}
      {#if menuHint}
        <div role="presentation" class:bx--search-menu-group__header={true}>
          {translateWithId(menuHint.code, menuHint)}
        </div>
      {/if}
      {#each menuMistakes as mistake, position (mistake.start)}
        {@const messageId = `${menuId}-${mistake.start}`}
        <div
          role={hasOptions ? "group" : undefined}
          aria-labelledby={hasOptions ? messageId : undefined}
          class:bx--search-menu-group--divider={position > 0 ||
            rows.length > 0 ||
            menuHint}
        >
          <div
            id={messageId}
            role="presentation"
            class:bx--search-menu-group__header={true}
            class:bx--token-search__problem={true}
          >
            {mistake.message}
          </div>
          {#if mistake.canFix}
            {@const index =
              rows.length +
              fixes.findIndex(({ start }) => start === mistake.start)}
            {@const [before, fix, after] = splitFix(
              translateWithId("didYouMean", { fix: mistake.fixName }),
              mistake.fixName ?? "",
            )}
            <!-- svelte-ignore a11y-click-events-have-key-events -->
            <div
              id={optionId(index)}
              role="option"
              tabindex="-1"
              aria-selected={$highlightedId === optionId(index)}
              class:bx--search-menu-item={true}
              class:bx--search-menu-item--highlighted={$highlightedId ===
                optionId(index)}
              on:click={() => correct(mistake.fix ?? "")}
              on:mouseenter={() => setPointerActive(optionId(index))}
              on:mouseleave={() => setPointerActive(null)}
            >
              <span class:bx--token-search__label={true}
                >{before}<strong>{fix}</strong>{after}</span
              >
              {#if index === tabIndex}
                <Kbd size="sm" shortcut="Tab" aria-hidden="true" />
              {/if}
            </div>
          {/if}
        </div>
      {/each}
    </div>
  </FloatingPortal>
{/if}
