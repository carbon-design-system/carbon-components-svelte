<script>
  /**
   * @restProps {button}
   */

  /**
   * @event close
   * @type {object}
   * @property {"escape-key" | "outside-click" | "tab-key"} trigger
   */

  /**
   * @typedef {"notSorted" | "columnDirection" | "sortTextAscending" | "sortTextDescending" | "sortNumberAscending" | "sortNumberDescending" | "sortDateAscending" | "sortDateDescending" | "columnSortActions" | "moveUp" | "moveDown" | "removeColumn" | "addColumn" | "clearSort"} ToolbarSortByTranslationId
   */

  /**
   * @typedef {object} ToolbarSortByTranslationParams
   * @property {string} [name] - Name of the column
   * @property {string} [direction] - Text of its sort direction
   */

  /**
   * Specify what the columns hold, by key, for the names of the sort
   * directions: "A to Z", "Smallest first" or "Oldest first". Unset, the
   * first value of the column decides, and a column aligned to the end holds
   * numbers.
   * @type {Record<string, "text" | "number" | "date">}
   */
  export let columnTypes = {};

  /** Specify the accessible name of the button, and the panel's heading. */
  export let labelText = "Sort";

  /**
   * Specify the panel alignment relative to the button.
   * @type {"start" | "end"}
   */
  export let align = "end";

  /**
   * Set to `true` to open the panel.
   * @bindable writable
   */
  export let open = false;

  /**
   * Obtain a reference to the button HTML element.
   * @type {null | HTMLButtonElement}
   * @bindable readonly
   */
  export let ref = null;

  /** Default translation ids */
  export const translationIds = /** @type {const} */ ({
    notSorted: "notSorted",
    columnDirection: "columnDirection",
    sortTextAscending: "sortTextAscending",
    sortTextDescending: "sortTextDescending",
    sortNumberAscending: "sortNumberAscending",
    sortNumberDescending: "sortNumberDescending",
    sortDateAscending: "sortDateAscending",
    sortDateDescending: "sortDateDescending",
    columnSortActions: "columnSortActions",
    moveUp: "moveUp",
    moveDown: "moveDown",
    removeColumn: "removeColumn",
    addColumn: "addColumn",
    clearSort: "clearSort",
  });

  /**
   * Override the texts of the panel. Unset, it uses `setTranslateContext`,
   * which receives the same id and `params`, then English.
   * @type {(id: ToolbarSortByTranslationId, params: ToolbarSortByTranslationParams) => string}
   */
  export let translateWithId = function translateWithId(id, params) {
    return (
      translate?.(id, params) ??
      defaultTranslations[id]
        .replace("{name}", String(params.name))
        .replace("{direction}", String(params.direction))
    );
  };

  import { createEventDispatcher, getContext, tick } from "svelte";
  import { readable } from "svelte/store";
  import Menu from "../Menu/Menu.svelte";
  import MenuDivider from "../Menu/MenuDivider.svelte";
  import MenuItem from "../Menu/MenuItem.svelte";
  import Popover from "../Popover/Popover.svelte";
  import BuiltinAdd from "../icons/Add.svelte";
  import BuiltinArrowDown from "../icons/ArrowDown.svelte";
  import BuiltinArrowUp from "../icons/ArrowUp.svelte";
  import BuiltinArrowsVertical from "../icons/ArrowsVertical.svelte";
  import BuiltinOverflowMenuVertical from "../icons/OverflowMenuVertical.svelte";
  import { focusQuietly } from "../utils/focus.js";
  import { getIconContext } from "../utils/icon-context.js";
  import { isImeComposition } from "../utils/ime-composition.js";
  import { getTranslateContext } from "../utils/translate-context.js";
  import { selectorTabbable } from "../utils/trap-focus.js";
  import { columnType, headerText } from "./data-table-utils.js";
  import { setSortRule, SORT_TEXTS } from "./sort-rules.js";

  /** @typedef {import("./sort-rules.js").SortRule} SortRule */

  const {
    Add = BuiltinAdd,
    ArrowDown = BuiltinArrowDown,
    ArrowUp = BuiltinArrowUp,
    ArrowsVertical = BuiltinArrowsVertical,
    OverflowMenuVertical = BuiltinOverflowMenuVertical,
  } = getIconContext();
  const translate = getTranslateContext();

  /** @type {Record<ToolbarSortByTranslationId, string>} */
  const defaultTranslations = {
    [translationIds.notSorted]: "Not sorted",
    [translationIds.columnDirection]: "{name}, {direction}",
    [translationIds.sortTextAscending]: "A to Z",
    [translationIds.sortTextDescending]: "Z to A",
    [translationIds.sortNumberAscending]: "Smallest first",
    [translationIds.sortNumberDescending]: "Largest first",
    [translationIds.sortDateAscending]: "Oldest first",
    [translationIds.sortDateDescending]: "Newest first",
    [translationIds.columnSortActions]: "Move or remove {name}",
    [translationIds.moveUp]: "Move up",
    [translationIds.moveDown]: "Move down",
    [translationIds.removeColumn]: "Remove",
    [translationIds.addColumn]: "Add column",
    [translationIds.clearSort]: "Clear",
  };

  const dispatch = createEventDispatcher();
  const table = getContext("carbon:DataTable");
  /** @type {import("svelte/store").Readable<ReadonlyArray<Record<string, unknown>>>} */
  const tableRows = table?.tableRows ?? readable([]);
  /** @type {import("svelte/store").Readable<undefined | import("./sort-rules.js").TableSort>} */
  const tableSort = table?.tableSort ?? readable(undefined);

  /** @type {null | HTMLDivElement} */
  let panel = null;
  /** @type {null | HTMLButtonElement} */
  let addButton = null;
  let addOpen = false;

  $: rules = $tableSort?.rules ?? [];
  $: headers = $tableSort?.headers ?? [];
  // Read as the panel opens, so a closed one costs the table nothing.
  $: sorted = open
    ? rules.map(({ key, direction }) => {
        const header = headers.find((header) => header.key === key);
        const type =
          columnTypes[key] ??
          (header && !header.empty ? columnType($tableRows, header) : "text");
        const [, textId] =
          SORT_TEXTS[type].find(([id]) => id === direction) ??
          SORT_TEXTS[type][0];
        return {
          key,
          name: header ? headerText(header) : key,
          direction,
          textId,
        };
      })
    : [];
  $: unsorted = headers.filter(
    (header) =>
      $tableSort?.isSortable(header) &&
      !rules.some(({ key }) => key === header.key),
  );
  $: stays = headers.some(
    (header) =>
      $tableSort?.sortsAlways(header) &&
      rules.some(({ key }) => key === header.key),
  );
  $: canAdd =
    unsorted.length > 0 && (rules.length === 0 || $tableSort?.multiple);

  $: if (open) start();

  async function start() {
    await tick();
    const target = panel?.querySelector("button") ?? panel;
    if (target) focusQuietly(target, { preventScroll: true });
  }

  /** @param {"escape-key" | "outside-click" | "tab-key"} trigger */
  function close(trigger) {
    open = false;
    if (trigger !== "outside-click") ref?.focus();
    dispatch("close", { trigger });
  }

  /** @param {ReadonlyArray<SortRule>} next */
  function apply(next) {
    table?.applySort(next);
  }

  /** @param {SortRule} rule */
  function turn({ key, direction }) {
    apply(
      setSortRule(
        rules,
        key,
        direction === "ascending" ? "descending" : "ascending",
      ),
    );
  }

  // One menu serves every column.
  let menuOpen = false;
  /** @type {null | HTMLButtonElement} */
  let menuAnchor = null;
  let menuKey = "";
  $: menuIndex = sorted.findIndex(({ key }) => key === menuKey);

  /**
   * @param {MouseEvent & { currentTarget: HTMLButtonElement }} event
   * @param {string} key
   */
  function toggleMenu({ currentTarget }, key) {
    menuOpen = !(menuOpen && menuKey === key);
    menuAnchor = currentTarget;
    menuKey = key;
  }

  /** @param {number} index */
  async function focusRow(index) {
    await tick();
    const buttons = /** @type {NodeListOf<HTMLElement>} */ (
      panel?.querySelectorAll("li > [aria-haspopup]") ?? []
    );
    const button = buttons[Math.min(index, buttons.length - 1)] ?? addButton;
    if (button) focusQuietly(button);
  }

  /** @param {1 | -1} step */
  function move(step) {
    const next = [...rules];
    const [rule] = next.splice(menuIndex, 1);
    next.splice(menuIndex + step, 0, rule);
    const index = menuIndex + step;
    apply(next);
    focusRow(index);
  }

  function remove() {
    const index = menuIndex;
    apply(setSortRule(rules, menuKey, "none"));
    focusRow(index);
  }

  function clear() {
    apply([]);
    focusRow(0);
  }

  /** @param {CustomEvent<{ target: HTMLElement }>} event */
  function handleOutsideClick({ detail: { target } }) {
    // The button closes the panel itself, and the menus are outside it.
    if (ref?.contains(target) || target.closest(".bx--menu")) return;
    close("outside-click");
  }

  /** @param {KeyboardEvent} event */
  function handleKeydown(event) {
    if (!open) return;
    if (event.key === "Escape" && !isImeComposition(event)) {
      event.stopPropagation();
      close("escape-key");
    } else if (event.key === "Tab" && event.target !== ref) {
      const stops = [...(panel?.querySelectorAll(selectorTabbable) ?? [])];
      const edge = event.shiftKey ? stops[0] : stops[stops.length - 1];
      if (event.target !== edge) return;
      // Going on, Tab moves from the button to what comes after it.
      if (event.shiftKey) event.preventDefault();
      close("tab-key");
    }
  }
</script>

<div class:bx--column-settings-container={true}>
  <button
    bind:this={ref}
    type="button"
    {...$$restProps}
    class={[
      "bx--overflow-menu bx--toolbar-action",
      open && "bx--overflow-menu--open",
      $$restProps.class,
    ]
      .filter(Boolean)
      .join(" ")}
    aria-haspopup="dialog"
    aria-expanded={open ? "true" : "false"}
    aria-label={$$restProps["aria-label"] ?? labelText}
    on:click={() => {
      open = !open;
    }}
    on:keydown={handleKeydown}
  >
    <svelte:component
      this={ArrowsVertical}
      title={labelText}
      class="bx--overflow-menu__icon"
    />
  </button>
  <Popover
    {open}
    portalPopover
    align="bottom-{align}"
    on:click:outside={handleOutsideClick}
  >
    <div
      bind:this={panel}
      role="dialog"
      aria-label={labelText}
      tabindex="-1"
      class:bx--column-settings={true}
      on:keydown={handleKeydown}
    >
      <div class:bx--column-settings__header={true}>
        <h2 class:bx--column-settings__heading={true}>{labelText}</h2>
      </div>
      {#if sorted.length > 0}
        <ol aria-label={labelText} class:bx--column-settings__list={true}>
          {#each sorted as { key, name, direction, textId }, index (key)}
            {@const directionText = translateWithId(textId, { name })}
            <li class:bx--column-settings__row={true}>
              <span aria-hidden="true" class:bx--sort-by__position={true}
                >{index + 1}</span
              >
              <span class:bx--sort-by__name={true}><bdi>{name}</bdi></span>
              <button
                type="button"
                class:bx--sort-by__button={true}
                aria-label={translateWithId("columnDirection", {
                  name,
                  direction: directionText,
                })}
                on:click={() => turn({ key, direction })}
              >
                {directionText}
                <svelte:component
                  this={direction === "descending" ? ArrowDown : ArrowUp}
                />
              </button>
              <button
                type="button"
                class:bx--column-settings__button={true}
                aria-haspopup="menu"
                aria-expanded={menuOpen && menuKey === key ? "true" : "false"}
                aria-label={translateWithId("columnSortActions", { name })}
                on:click={(event) => toggleMenu(event, key)}
              >
                <svelte:component this={OverflowMenuVertical} />
              </button>
            </li>
          {/each}
        </ol>
      {:else}
        <p class:bx--sort-by__none={true}>{translateWithId("notSorted", {})}</p>
      {/if}
      {#if canAdd || (sorted.length > 1 && !stays)}
        <div class:bx--sort-by__footer={true}>
          {#if canAdd}
            <button
              bind:this={addButton}
              type="button"
              class:bx--sort-by__button={true}
              aria-haspopup="menu"
              aria-expanded={addOpen ? "true" : "false"}
              on:click={() => {
                addOpen = !addOpen;
              }}
            >
              <svelte:component this={Add} />
              {translateWithId("addColumn", {})}
            </button>
          {/if}
          {#if sorted.length > 1 && !stays}
            <button
              type="button"
              class:bx--sort-by__button={true}
              class:bx--sort-by__clear={true}
              on:click={clear}>{translateWithId("clearSort", {})}</button
            >
          {/if}
        </div>
      {/if}
      <Menu
        anchor={addButton}
        bind:open={addOpen}
        intrinsicWidth
        labelText={translateWithId("addColumn", {})}
      >
        {#each unsorted as header (header.key)}
          <MenuItem
            labelText={headerText(header)}
            on:click={() =>
              apply(setSortRule(rules, header.key, "ascending", true))}
          />
        {/each}
      </Menu>
      <Menu
        anchor={menuAnchor}
        bind:open={menuOpen}
        intrinsicWidth
        intrinsicAlign="end"
        labelText={translateWithId("columnSortActions", {
          name: sorted[menuIndex]?.name,
        })}
      >
        {#if sorted.length > 1}
          <MenuItem
            labelText={translateWithId("moveUp", {})}
            disabled={menuIndex <= 0}
            on:click={() => move(-1)}
          />
          <MenuItem
            labelText={translateWithId("moveDown", {})}
            disabled={menuIndex === sorted.length - 1}
            on:click={() => move(1)}
          />
          <MenuDivider />
        {/if}
        <MenuItem
          labelText={translateWithId("removeColumn", {})}
          disabled={stays && sorted.length === 1}
          on:click={remove}
        />
      </Menu>
    </div>
  </Popover>
</div>
