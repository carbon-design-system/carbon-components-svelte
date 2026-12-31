// @ts-check
import { resolvePath } from "./data-table-utils.js";

/**
 * @typedef {{ count: number; sum: number; min: number; max: number }} Tally
 * @typedef {{ value: unknown; text: string; order: number }} Member One value of a field.
 * @typedef {{ members: Member[]; cells: Map<Member, Tally>; total: Tally }} Line
 * @typedef {Map<Member, Branch | Line>} Branch
 */

const TOTAL_KEY = "column-total";
/** @type {Intl.NumberFormatOptions} */
const PERCENT = {
  style: "percent",
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
};

/** @type {Set<string>} */
const warned = new Set();

/** @param {string} message */
function warnOnce(message) {
  if (warned.has(message)) return;
  warned.add(message);
  console.warn(`[carbon-components-svelte] pivot: ${message}`);
}

/** @returns {Tally} */
const createTally = () => ({
  count: 0,
  sum: 0,
  min: Number.POSITIVE_INFINITY,
  max: Number.NEGATIVE_INFINITY,
});

/**
 * @param {Tally} tally
 * @param {number} value
 */
function add(tally, value) {
  tally.count += 1;
  tally.sum += value;
  if (value < tally.min) tally.min = value;
  if (value > tally.max) tally.max = value;
}

/**
 * @param {ReadonlyArray<Tally | undefined>} tallies
 * @returns {Tally | undefined} `undefined` without any
 */
function merge(tallies) {
  /** @type {Tally | undefined} */
  let merged;
  for (const tally of tallies) {
    if (!tally) continue;
    merged ??= createTally();
    merged.count += tally.count;
    merged.sum += tally.sum;
    merged.min = Math.min(merged.min, tally.min);
    merged.max = Math.max(merged.max, tally.max);
  }
  return merged;
}

/**
 * @param {Tally | undefined} tally
 * @param {import("./pivot.js").PivotSummary} summary
 * @returns {number | null}
 */
function summarize(tally, summary) {
  if (!tally) return null;
  if (summary === "count") return tally.count;
  if (tally.count === 0) return null;
  return summary === "average" ? tally.sum / tally.count : tally[summary];
}

/**
 * @param {unknown} value
 * @returns {string} Empty for a missing value
 */
function textOf(value) {
  if (value === null || value === undefined) return "";
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? "" : value.toISOString();
  }
  return String(value);
}

/** The values of a field in the order they come, the missing one last. */
function createMembers() {
  /** @type {Map<string, Member>} */
  const members = new Map();
  return {
    /** @param {unknown} value */
    of(value) {
      const text = textOf(value);
      let member = members.get(text);
      if (!member) {
        const order = text === "" ? Number.POSITIVE_INFINITY : members.size;
        member = { value: text === "" ? null : value, text, order };
        members.set(text, member);
      }
      return member;
    },
    list: () => [...members.values()].sort(byOrder),
    hasMissing: () => members.has(""),
  };
}

/**
 * @param {Member} a
 * @param {Member} b
 */
const byOrder = (a, b) => (a === b ? 0 : a.order - b.order);

/**
 * @param {Line} a
 * @param {Line} b
 */
function byMembers(a, b) {
  for (const [index, member] of a.members.entries()) {
    const order = byOrder(member, b.members[index]);
    if (order !== 0) return order;
  }
  return 0;
}

/** @type {typeof import("./pivot.js").pivot} */
export function pivot(records, options) {
  const { value: valueKey, totalText = "All", emptyText = "None" } = options;
  const summary = valueKey === undefined ? "count" : (options.summary ?? "sum");
  if (options.summary && options.summary !== summary) {
    warnOnce(`summary "${options.summary}" needs a value.`);
  }
  let { share } = options;
  if (share && summary !== "sum" && summary !== "count") {
    warnOnce(`share has no meaning with summary "${summary}".`);
    share = undefined;
  }

  const fields = options.rows.map((field) => {
    const header = typeof field === "string" ? { key: field } : field;
    return {
      header,
      path: header.key,
      // A row has an `id` of its own.
      key: header.key === "id" ? "row:id" : header.key,
      members: createMembers(),
    };
  });
  /** @type {import("./pivot.js").PivotColumnField} */
  const columnField =
    typeof options.columns === "string"
      ? { key: options.columns }
      : options.columns;
  const columnMembers = createMembers();
  for (const value of options.columnOrder ?? []) {
    if (textOf(value) !== "") columnMembers.of(value);
  }

  /** @type {Line[]} */
  const lines = [];
  /** @type {Branch} */
  const root = new Map();

  /** @param {Record<string, unknown>} record */
  function lineOf(record) {
    const members = fields.map(({ path, members }) =>
      members.of(resolvePath(record, path)),
    );
    let branch = root;
    for (const member of members.slice(0, -1)) {
      let next = /** @type {Branch | undefined} */ (branch.get(member));
      if (!next) {
        next = new Map();
        branch.set(member, next);
      }
      branch = next;
    }
    const last = members[members.length - 1];
    let line = /** @type {Line | undefined} */ (branch.get(last));
    if (!line) {
      line = { members, cells: new Map(), total: createTally() };
      branch.set(last, line);
      lines.push(line);
    }
    return line;
  }

  for (const item of records) {
    const record = /** @type {Record<string, unknown>} */ (item);
    const line = lineOf(record);
    const column = columnMembers.of(resolvePath(record, columnField.key));
    let cell = line.cells.get(column);
    if (!cell) {
      cell = createTally();
      line.cells.set(column, cell);
    }
    const value = valueKey === undefined ? 1 : resolvePath(record, valueKey);
    if (typeof value === "number" && !Number.isNaN(value)) {
      add(cell, value);
      add(line.total, value);
    } else if (value !== null && value !== undefined && value !== "") {
      warnOnce(`"${valueKey}" has a value that isn't a number. It's left out.`);
    }
  }
  lines.sort(byMembers);

  const columns = columnMembers.list();
  const columnTotals = new Map(
    columns.map((column) => [
      column,
      merge(lines.map((line) => line.cells.get(column))),
    ]),
  );
  const allTotal = merge(lines.map((line) => line.total));

  /**
   * @param {ReadonlyArray<Line>} part One row, or those of a group
   * @param {Member} column
   */
  function numberOf(part, column) {
    const amount = summarize(
      merge(part.map((line) => line.cells.get(column))),
      summary,
    );
    if (!share || amount === null) return amount;
    const whole = summarize(
      share === "row"
        ? merge(part.map((line) => line.total))
        : share === "column"
          ? columnTotals.get(column)
          : allTotal,
      summary,
    );
    return whole ? amount / whole : null;
  }

  /** @type {Map<string, Line>} */
  const linesById = new Map();
  /** @param {ReadonlyArray<import("./pivot.js").PivotRow>} rows */
  const linesOf = (rows) => rows.flatMap(({ id }) => linesById.get(id) ?? []);

  /** @param {Member} column */
  const keyOf = (column) => `column:${column.text}`;

  const rows = lines.map((line) => {
    const id = line.members
      .map(({ text }) => encodeURIComponent(text))
      .join("/");
    linesById.set(id, line);
    /** @type {import("./pivot.js").PivotRow} */
    const row = { id };
    for (const [index, { key }] of fields.entries()) {
      row[key] = line.members[index].value;
    }
    for (const column of columns) {
      row[keyOf(column)] = numberOf([line], column);
    }
    row[TOTAL_KEY] = summarize(line.total, summary);
    return row;
  });

  const [first] = fields;
  const isGrouped = fields.length > 1;
  /** @type {import("./pivot.js").PivotHeader[]} */
  const headers = (isGrouped ? fields.slice(1) : fields).map(
    ({ header, key, members }) => {
      const { display } = header;
      const named = { value: header.key, ...header, key };
      // A `display` would replace the format of a number column.
      if (!members.hasMissing() || (!display && header.kind === "number")) {
        return named;
      }
      return {
        ...named,
        display: (value, row) =>
          value === null ? emptyText : display ? display(value, row) : value,
      };
    },
  );
  for (const column of columns) {
    headers.push({
      key: keyOf(column),
      value:
        column.text === ""
          ? emptyText
          : (columnField.display?.(column.value) ?? column.text),
      kind: "number",
      format: share ? PERCENT : options.format,
      summary: (part) => numberOf(linesOf(part), column),
    });
  }
  headers.push({
    key: TOTAL_KEY,
    value: totalText,
    kind: "number",
    format: options.format,
    summary: (part) =>
      summarize(merge(linesOf(part).map((line) => line.total)), summary),
  });

  /** @type {Record<string, number | null>} */
  const totals = {};
  for (const column of columns) {
    totals[keyOf(column)] = summarize(columnTotals.get(column), summary);
  }
  totals[TOTAL_KEY] = summarize(allTotal, summary);

  return {
    headers,
    rows,
    groupBy: isGrouped
      ? (row) => {
          const value = row[first.key];
          return value === null
            ? emptyText
            : String(first.header.display?.(value, row) ?? textOf(value));
        }
      : undefined,
    totals,
  };
}
