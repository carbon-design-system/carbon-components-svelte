// @ts-check

/** 7.2in, which fits A4 and Letter with half an inch around it. */
const PAGE_WIDTH = 691;
/** The same page turned, 10.2in. */
const TURNED_PAGE_WIDTH = 980;

/**
 * @param {ReadonlyArray<number>} widths
 */
const sum = (widths) => widths.reduce((total, width) => total + width, 0);

/**
 * @param {ReadonlyArray<number>} widths
 * @param {number} [pageWidth]
 * @returns {number[][]}
 */
export function splitColumns(widths, pageWidth = PAGE_WIDTH) {
  /** @type {number[][]} */
  const parts = [[0]];
  let used = widths[0] ?? 0;
  for (let index = 1; index < widths.length; index++) {
    const part = parts[parts.length - 1];
    if (part.length > 1 && used + widths[index] > pageWidth) {
      parts.push([0, index]);
      used = widths[0] + widths[index];
    } else {
      part.push(index);
      used += widths[index];
    }
  }
  return parts;
}

/**
 * @template Item
 * @param {{
 *   className: string;
 *   title: string;
 *   about: string;
 *   columns: ReadonlyArray<{ label: string; width: number; end: boolean; number: boolean }>;
 *   rows: ReadonlyArray<Item>;
 *   getText: (row: Item, columnIndex: number) => string;
 *   isGroup: (row: Item) => boolean;
 *   totals: ReadonlyArray<string> | null;
 *   wide: "split" | "turn";
 *   partText: (part: number, total: number) => string;
 * }} options
 * @returns {HTMLDivElement}
 */
export function createPrintView({
  className,
  title,
  about,
  columns,
  rows,
  getText,
  isGroup,
  totals,
  wide,
  partText,
}) {
  const view = document.createElement("div");
  view.className = className;
  view.dataset.wide = wide;

  const widths = columns.map((column) => column.width);
  const parts =
    wide === "split" ? splitColumns(widths) : [columns.map((_, i) => i)];

  parts.forEach((part, partIndex) => {
    const table = document.createElement("table");
    const partWidth = sum(part.map((index) => widths[index]));
    if (wide === "turn" && partWidth > TURNED_PAGE_WIDTH) {
      table.style.setProperty("zoom", `${TURNED_PAGE_WIDTH / partWidth}`);
    }

    const group = table.appendChild(document.createElement("colgroup"));
    for (const index of part) {
      const col = group.appendChild(document.createElement("col"));
      col.style.width = `${(100 * widths[index]) / partWidth}%`;
    }

    /**
     * @param {HTMLTableSectionElement} section
     * @param {"th" | "td"} tag
     * @param {(index: number) => string} text
     */
    const addRow = (section, tag, text) => {
      const row = section.appendChild(document.createElement("tr"));
      for (const index of part) {
        const cell = row.appendChild(document.createElement(tag));
        if (columns[index].number) {
          cell.dataset.align = "number";
          cell.appendChild(document.createElement("bdi")).textContent =
            text(index);
        } else {
          cell.textContent = text(index);
          if (columns[index].end) cell.dataset.align = "end";
        }
      }
      return row;
    };

    // The browser repeats the head on every page.
    const head = table.appendChild(document.createElement("thead"));
    const name = [title, about].filter(Boolean).join(", ");
    if (name || parts.length > 1) {
      const row = head.appendChild(document.createElement("tr"));
      row.dataset.row = "title";
      const cell = row.appendChild(document.createElement("th"));
      cell.colSpan = part.length;
      if (parts.length > 1) {
        const label = cell.appendChild(document.createElement("span"));
        label.textContent = partText(partIndex + 1, parts.length);
      }
      if (title) {
        cell.appendChild(document.createElement("strong")).textContent = title;
      }
      if (about) cell.append(title ? `, ${about}` : about);
    }
    addRow(head, "th", (index) => columns[index].label);

    const body = table.appendChild(document.createElement("tbody"));
    for (const item of rows) {
      const group = isGroup(item);
      const row = addRow(body, group ? "th" : "td", (index) =>
        getText(item, index),
      );
      if (group) row.dataset.row = "group";
    }
    // Not a `tfoot`, which the browser would repeat on every page.
    if (totals && part.some((index) => index > 0 && totals[index])) {
      addRow(body, "td", (index) => totals[index]).dataset.row = "total";
    }

    view.append(table);
  });

  return view;
}
