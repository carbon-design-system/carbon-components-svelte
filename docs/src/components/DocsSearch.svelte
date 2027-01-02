<script lang="ts">
  import {
    HeaderSearch,
    SearchMenuGroup,
    SearchMenuItem,
  } from "carbon-components-svelte";
  import {
    fuzzyMatch,
    highlightSegments,
  } from "carbon-components-svelte/src/utils/fuzzy-match.js";
  import Code from "carbon-icons-svelte/lib/Code.svelte";
  import Document from "carbon-icons-svelte/lib/Document.svelte";
  import Parameter from "carbon-icons-svelte/lib/Parameter.svelte";
  import Ruler from "carbon-icons-svelte/lib/Ruler.svelte";
  import { onMount, tick } from "svelte";
  import { goto } from "../router";
  import { createSearch, type SearchDocument } from "../search";
  import type { CompactPage } from "../search-index";
  import type { CompactNames, NameHit, NameResults } from "../search-names";
  import { theme } from "../store";

  /** Whether the search is open. */
  export let active = false;

  type Row = Omit<NameHit, "href"> & {
    href?: string;
    icon?: typeof Code;
    /** Shows the rest of its group. */
    isMore?: boolean;
  };
  type Group = {
    label: string;
    rows: Row[];
    /** What to mark in the names of its rows. */
    query: string;
  };

  const ROWS = 5;
  /** More rows than this are slow to draw, and nobody reads them. */
  const MAX_ROWS = 50;
  const NO_NAMES: NameResults = {
    groups: [],
    lead: false,
    fits: false,
    text: "",
  };
  const TERM_SEPARATOR_RE = /\s+/;

  /**
   * The search index loads on its own, when the search opens or the page
   * is idle, so it isn't in the site's main chunk.
   */
  let search: ((query: string) => SearchDocument[]) | undefined;
  let searchLoading: Promise<void> | undefined;
  function loadSearch() {
    searchLoading ??= Promise.all([
      import("../SEARCH_INDEX.json"),
      import("../search-index"),
    ]).then(([index, { expandSearchIndex }]) => {
      // Bun's dev server resolves a JSON import to the bare value.
      const pages = (index.default ?? index) as CompactPage[];
      search = createSearch(expandSearchIndex(pages));
    });
    return searchLoading;
  }

  /** Props, tokens and icons. Without them the search still finds pages. */
  let names: typeof import("../search-names") | undefined;
  let searchNames:
    | ReturnType<(typeof import("../search-names"))["createNameSearch"]>
    | undefined;
  let namesLoading: Promise<void> | undefined;
  function loadNames() {
    namesLoading ??= Promise.all([
      import("../SEARCH_NAMES.json"),
      import("../search-names"),
      import("../search-tokens"),
    ])
      .then(([list, module, { SEARCH_TOKENS }]) => {
        names = module;
        searchNames = module.createNameSearch(
          (list.default ?? list) as unknown as CompactNames,
          SEARCH_TOKENS,
        );
      })
      .catch(() => {
        // The next time the search opens, it tries again.
        namesLoading = undefined;
      });
    return namesLoading;
  }

  let value = "";
  let ref: HTMLInputElement | null = null;
  /** The groups that show all their rows, by label. */
  let opened: string[] = [];
  let copied = "";
  let notCopied = "";
  let status = "";

  $: if (active || value) loadSearch();
  $: if (active) loadNames();
  $: startOver(value);

  function startOver(_query: string) {
    opened = [];
    copied = "";
    notCopied = "";
    status = "";
  }

  const toPageRow = (page: SearchDocument): Row => ({
    id: page.id,
    text: page.text,
    detail: page.isComponent ? "" : page.description,
    href: page.href,
    icon: page.isComponent ? Code : Document,
  });

  const toNameRow = (hit: NameHit): Row => ({
    ...hit,
    icon:
      hit.isIcon || hit.color
        ? undefined
        : hit.id.startsWith("token-")
          ? Ruler
          : Parameter,
  });

  $: pages = search?.(value) ?? [];
  $: found = searchNames?.(value, $theme) ?? NO_NAMES;
  $: pageGroups = [
    {
      label: "Components",
      rows: pages.filter((page) => page.isComponent).map(toPageRow),
      query: value,
    },
    {
      label: "Sections",
      rows: pages.filter((page) => !page.isComponent).map(toPageRow),
      query: value,
    },
  ];
  $: nameGroups = found.groups.map(({ label, hits }) => ({
    label,
    rows: hits.map(toNameRow),
    query: found.text,
  }));
  $: namesFirst = names?.isNameFirst(found, pages, value);
  $: groups = (
    namesFirst ? [...nameGroups, ...pageGroups] : [...pageGroups, ...nameGroups]
  )
    .filter((group) => group.rows.length > 0)
    .map((group) => cut(group, opened));
  $: drawIcons(groups);

  function cut(group: Group, openGroups: string[]): Group {
    const { label, rows } = group;
    if (openGroups.includes(label) || rows.length <= ROWS + 1) {
      return { ...group, rows: rows.slice(0, MAX_ROWS) };
    }
    const more = {
      // The row it makes room for keeps its place, and the highlight.
      id: rows[ROWS].id,
      text:
        rows.length > MAX_ROWS
          ? `Show ${MAX_ROWS} of ${rows.length}`
          : `Show all ${rows.length}`,
      detail: "",
      isMore: true,
    };
    return { ...group, rows: [...rows.slice(0, ROWS), more] };
  }

  /** Each letter's icons are a file, which loads when a row shows one. */
  const drawings: Record<string, Record<string, string>> = {};
  const letterOf = (icon: string) => icon[0].toLowerCase();
  const lettersLoading = new Set<string>();
  function drawIcons(shown: Group[]) {
    for (const row of shown.flatMap((group) => group.rows)) {
      if (!row.isIcon) continue;
      const letter = letterOf(row.text);
      if (lettersLoading.has(letter)) continue;
      lettersLoading.add(letter);
      fetch(`/search-icons/${letter}.json`)
        .then((response) => response.json())
        .then((drawn) => {
          drawings[letter] = drawn;
        })
        .catch(() => lettersLoading.delete(letter));
    }
  }

  const rowId = (row: Row) => `docs-search-${row.id}`;

  function handleRowClick(event: Event, label: string, row: Row) {
    if (!row.isMore && !row.isIcon) return;
    // Selecting a row closes the search.
    event.stopImmediatePropagation();
    if (row.isMore) opened = [...opened, label];
    else copyImport(row.text);
  }

  async function copyImport(name: string) {
    const code = `import ${name} from "carbon-icons-svelte/lib/${name}.svelte";`;
    try {
      await navigator.clipboard.writeText(code);
      copied = name;
      status = `Copied the import of ${name}`;
    } catch {
      value = code;
      await tick();
      ref?.select();
      notCopied = name;
      status = `Couldn't copy. The import of ${name} is selected in the search field.`;
    }
  }

  /** Enter with no row chosen opens the first one. */
  async function openFirst() {
    const query = value;
    await Promise.all([loadSearch(), loadNames()]);
    await tick();
    if (!active || value !== query) return;
    const [row] = groups[0]?.rows ?? [];
    if (row) document.getElementById(rowId(row))?.click();
  }

  /** Build highlighted label HTML from `segments`. */
  function toHtml(segments: { text: string; match: boolean }[]) {
    return segments
      .map((s) => {
        const escaped = s.text
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;");
        return s.match
          ? `<strong class="bx--search-menu-item__highlight">${escaped}</strong>`
          : escaped;
      })
      .join("");
  }

  /**
   * Match `query` against `text` by OR-ing per-term fuzzy matches, mirroring how
   * `search` matches each term independently. A single whole-string match would
   * fail whenever the query spans two displayed fields (e.g. "multiselect bas"
   * matching text "MultiSelect" + description "Basic") or a query term isn't
   * present in this particular field at all.
   */
  function matchQuery(text: string, query: string) {
    const terms = query.trim().split(TERM_SEPARATOR_RE).filter(Boolean);
    if (terms.length === 0) return { matched: true, indices: [] as number[] };
    const indices = new Set<number>();
    let matched = false;
    for (const term of terms) {
      const result = fuzzyMatch(text, term);
      if (result.matched) {
        matched = true;
        for (const i of result.indices) indices.add(i);
      }
    }
    return { matched, indices: [...indices].sort((a, b) => a - b) };
  }

  /** Highlight the query in the row's name or the text beside it. */
  function highlightHtml(text: string, query: string) {
    const { matched, indices } = matchQuery(text, query);
    return toHtml(highlightSegments(text, matched ? indices : []));
  }

  onMount(() => {
    // Safari has no `requestIdleCallback`.
    if ("requestIdleCallback" in window) {
      const id = requestIdleCallback(loadSearch, { timeout: 5000 });
      return () => cancelIdleCallback(id);
    }
    const id = setTimeout(loadSearch, 2000);
    return () => clearTimeout(id);
  });
</script>

<HeaderSearch
  bind:value
  bind:active
  bind:ref
  placeholder="Search"
  shortcut={["mod+k", "/"]}
  spellcheck="false"
  shouldFilter={false}
  match={matchQuery}
  on:keydown={(event) => {
    // Opening a row moves the focus to the search button, which the same
    // key press would then click.
    if (event.key === "Enter" && !event.isComposing) event.preventDefault();
  }}
  on:submit={openFirst}
  on:select={(e) => {
    // The menu's items are links, which would navigate natively; go
    // there in the page instead.
    if (!("item" in e.detail) || !e.detail.item.href) return;
    e.detail.event.preventDefault();
    goto(e.detail.item.href);
  }}
>
  <svelte:fragment slot="menu">
    {#each groups as group (group.label)}
      <SearchMenuGroup label={group.label}>
        {#each group.rows as row (row.id)}
          {@const isCopied = row.isIcon && copied === row.text}
          <SearchMenuItem
            id={rowId(row)}
            class={row.isIcon ? "docs-search-copy" : undefined}
            data-shown={isCopied || row === groups[0]?.rows[0] || undefined}
            text={row.text}
            href={row.href}
            icon={row.icon}
            endText={isCopied
              ? "Copied"
              : notCopied === row.text && row.isIcon
                ? "Not copied"
                : row.isIcon
                  ? "Copy import"
                  : undefined}
            on:click={(event) => handleRowClick(event, group.label, row)}
          >
            {#if row.color}
              <span class="bx--search-menu-item__icon" aria-hidden="true"
                ><span class="docs-search-swatch" style:background={row.color}
                ></span></span
              >
            {:else if row.isIcon && !row.isMore}
              <span class="bx--search-menu-item__icon" aria-hidden="true"
                ><svg width="16" height="16" viewBox="0 0 32 32"
                  >{@html drawings[letterOf(row.text)]?.[row.text] ?? ""}</svg
                ></span
              >
            {/if}
            <span class="docs-search-hit"
              ><span
                >{@html row.isMore
                  ? row.text
                  : highlightHtml(row.text, group.query)}</span
              >
              {#if row.detail}
                <span class="bx--header-search-menu-description"
                  >{@html highlightHtml(row.detail, value)}</span
                >
              {/if}</span
            >
          </SearchMenuItem>
        {/each}
      </SearchMenuGroup>
    {/each}
  </svelte:fragment>

  <svelte:fragment slot="noResults">No results</svelte:fragment>
</HeaderSearch>
<span class="bx--visually-hidden" role="status">{status}</span>

<style>
  :global(.docs-search-hit) {
    display: flex;
    align-items: baseline;
    gap: var(--cds-spacing-03);
    min-width: 0;
  }

  :global(.docs-search-hit > span) {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* The name is what was searched for, so the text beside it gives way. */
  :global(.docs-search-hit > span:not(:last-child)) {
    flex: none;
    max-width: 75%;
  }

  .docs-search-swatch {
    width: 1rem;
    height: 1rem;
    border: 1px solid var(--cds-border-strong-01);
    forced-color-adjust: none;
  }

  /* The row fills with `Highlight`, where the colors of a link don't show. */
  @media (forced-colors: active) {
    :global(
      .bx--search-menu-item--highlighted .bx--header-search-menu-description
    ) {
      color: HighlightText;
    }
  }

  /* What Enter does, on the row it does it to, which is the first one
     until another is chosen. Touch has no such row. */
  @media (hover: hover) {
    :global(
      .docs-search-copy:not([aria-selected="true"], [data-shown])
        .bx--search-menu-item__end
    ) {
      visibility: hidden;
    }
  }
</style>
