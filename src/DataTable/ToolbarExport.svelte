<script>
  /**
   * @template {import("./DataTable.svelte").DataTableRow} [Row=import("./DataTable.svelte").DataTableRow]
   * @restProps {button}
   */

  /**
   * @event export - Dispatched before the file is made. Call `preventDefault()` to make the file yourself, for example on a server.
   * @type {object}
   * @property {"csv" | "tsv" | "json"} format
   * @property {string} filename - The file name with its extension.
   * @property {"filtered" | "page" | "selected"} rowScope
   * @property {ReadonlyArray<Row>} rows - The rows to export, in the order the table shows them.
   */

  /**
   * @event close
   * @type {object}
   * @property {"escape-key" | "outside-click" | "select"} trigger
   */

  /**
   * Specify the formats to offer, one menu item each.
   * @type {ReadonlyArray<"csv" | "tsv" | "json">}
   */
  export let formats = ["csv", "json"];

  /**
   * Specify which rows to export.
   * `"filtered"` exports every row that matches the filters, on all pages.
   * `"page"` exports the rows of the current page, and `"selected"` the
   * selected rows that match the filters.
   * @type {"filtered" | "page" | "selected"}
   */
  export let rowScope = "filtered";

  /**
   * Return the rows to export, for a table that has only one page of them.
   * The export waits for a promise. Return nothing to skip the export, for
   * example after a request that failed.
   * @type {(() => ReadonlyArray<Row> | void | Promise<ReadonlyArray<Row> | void>) | undefined}
   */
  export let rows = undefined;

  /** Specify the file name. The export adds the extension of the format. */
  export let filename = "export";

  /**
   * Set to `true` to start CSV and TSV files with a byte order mark.
   * Excel needs it to read accents and other non-ASCII text.
   */
  export let bom = false;

  /**
   * Specify options for `toCsv`, which writes the CSV and TSV files.
   * @type {import("./data-table-utils.js").ToCsvOptions}
   */
  export let csvOptions = {};

  /**
   * Specify the text of the menu item for a format.
   * @type {(format: "csv" | "tsv" | "json") => string}
   */
  export let formatText = (format) => `Export ${format.toUpperCase()}`;

  /** Specify the trigger's accessible label and the menu's label. */
  export let labelText = "Export";

  /**
   * Set to `false` for a button with text, such as in `ToolbarBatchActions`.
   */
  export let iconOnly = true;

  /**
   * Specify the menu alignment relative to the trigger.
   * @type {"start" | "end"}
   */
  export let align = "end";

  /**
   * Set to `true` to open the menu.
   * @bindable writable
   */
  export let open = false;

  /**
   * Obtain a reference to the trigger HTML element.
   * @type {null | HTMLButtonElement}
   * @bindable readonly
   */
  export let ref = null;

  import { createEventDispatcher, getContext } from "svelte";
  import MenuItem from "../Menu/MenuItem.svelte";
  import MenuButton from "../MenuButton/MenuButton.svelte";
  import { MENU_SIZE_BY_TOOLBAR_SIZE } from "../constants/sizes.js";
  import BuiltinDownload from "../icons/Download.svelte";
  import { downloadFile } from "../utils/download-file.js";
  import { getIconContext } from "../utils/icon-context.js";
  import { exportFile, exportFilename } from "./export-rows.js";

  const { Download = BuiltinDownload } = getIconContext();

  const dispatch = createEventDispatcher();
  const toolbarCtx = getContext("carbon:Toolbar") ?? {};
  /** @type {import("svelte/store").Readable<"xs" | "sm" | "default"> | undefined} */
  const toolbarSize = toolbarCtx.toolbarSize;
  /** @type {{ getExport: (rowScope: "filtered" | "page" | "selected") => { headers: ReadonlyArray<import("./DataTable.svelte").DataTableHeader<Row>>; rows: ReadonlyArray<Row> } } | undefined} */
  const table = getContext("carbon:DataTable");

  let loading = false;
  let isEmpty = false;

  $: menuSize = MENU_SIZE_BY_TOOLBAR_SIZE[$toolbarSize ?? "default"] ?? "lg";
  // Read as the menu opens, so a closed one costs the table nothing.
  $: if (open) isEmpty = !rows && !table?.getExport(rowScope).rows.length;

  /** @param {"csv" | "tsv" | "json"} format */
  async function exportAs(format) {
    if (!table) return;
    const name = exportFilename(filename, format);
    const shown = table.getExport(rowScope);
    /** @type {ReadonlyArray<Row> | void} */
    let exported = shown.rows;
    if (rows) {
      loading = true;
      try {
        exported = await rows();
      } finally {
        loading = false;
      }
      if (!exported) return;
    }
    const proceed = dispatch(
      "export",
      { format, filename: name, rowScope, rows: exported },
      { cancelable: true },
    );
    if (!proceed) return;
    const { content, type } = exportFile(shown.headers, exported, format, {
      bom,
      csvOptions,
    });
    downloadFile(content, name, type);
  }
</script>

<MenuButton
  bind:ref
  bind:open
  {iconOnly}
  icon={Download}
  size={menuSize}
  {labelText}
  intrinsicAlign={align}
  {...$$restProps}
  class={[iconOnly && "bx--toolbar-action", $$restProps.class]
    .filter(Boolean)
    .join(" ")}
  on:close
>
  {#each formats as format (format)}
    <MenuItem
      labelText={formatText(format)}
      disabled={loading || isEmpty}
      on:click={() => exportAs(format)}
    />
  {/each}
</MenuButton>
