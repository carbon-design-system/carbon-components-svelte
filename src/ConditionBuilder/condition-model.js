// @ts-check
// The value of ConditionBuilder, and its words. No DOM.
import { BoundedFifoCache } from "../utils/bounded-fifo-cache.js";
import {
  getDateTimeFormatter,
  getNumberFormatter,
} from "../utils/intl-formatter-cache.js";

/**
 * @typedef {import("./condition-model.js").Condition} Condition
 * @typedef {import("./condition-model.js").ConditionGroup} ConditionGroup
 * @typedef {import("./condition-model.js").ConditionField} ConditionField
 * @typedef {import("./condition-model.js").ConditionOperator} ConditionOperator
 * @typedef {import("./condition-model.js").ConditionValue} ConditionValue
 * @typedef {import("./condition-model.js").ConditionPath} ConditionPath
 * @typedef {import("./condition-model.js").ConditionTranslate} ConditionTranslate
 * @typedef {import("./condition-model.js").ConditionTranslationId} ConditionTranslationId
 * @typedef {import("./condition-model.js").ItemKeys} ItemKeys
 */

const MINUTES_PER_DAY = 24 * 60;
const TIME = /^\d{2}:\d{2}$/;
const CURRENCY = /\p{Sc}/u;
const BIDI_MARKS = /[\u061c\u200e\u200f]/g;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** @type {Record<ConditionField["type"], ReadonlyArray<ConditionOperator>>} */
const OPERATORS = {
  number: ["gte", "lte", "eq"],
  date: ["gte", "lte", "eq"],
  timeRange: ["between", "notBetween"],
  select: ["in", "notIn"],
};

/** @type {Record<ConditionOperator, ConditionTranslationId>} */
const OPERATOR_TEXTS = {
  gte: "atLeast",
  lte: "atMost",
  eq: "isValue",
  neq: "isNotValue",
  in: "isValue",
  notIn: "isNotValue",
  between: "between",
  notBetween: "notBetween",
};

/** @type {Partial<Record<ConditionField["type"], Partial<Record<ConditionOperator, ConditionTranslationId>>>>} */
const OPERATOR_TEXTS_BY_TYPE = {
  number: { eq: "exactly" },
  date: { gte: "onOrAfter", lte: "onOrBefore", eq: "onDay" },
};

/**
 * The fields as written. The types keep each `type` as its literal.
 * @template {ReadonlyArray<ConditionField>} F
 * @param {F} fields
 * @returns {F}
 */
export function defineConditionFields(fields) {
  return fields;
}

/**
 * @param {Condition | ConditionGroup} item
 * @returns {item is ConditionGroup}
 */
export function isGroup(item) {
  return "items" in item;
}

/** @param {ConditionField} field */
export function operatorsOf(field) {
  return field.operators?.length ? field.operators : OPERATORS[field.type];
}

/** @param {ConditionOperator} operator */
export function takesSeveral(operator) {
  return operator === "in" || operator === "notIn";
}

/** @param {import("./condition-model.js").SelectConditionField} field */
export function itemsOf(field) {
  return field.items.map((item) =>
    typeof item === "string" ? { id: item, text: item } : item,
  );
}

/**
 * @param {ConditionField["type"] | undefined} type
 * @param {ConditionOperator} operator
 */
export function operatorTextId(type, operator) {
  return (
    (type && OPERATOR_TEXTS_BY_TYPE[type]?.[operator]) ??
    OPERATOR_TEXTS[operator]
  );
}

/**
 * @param {ConditionField} field
 * @param {ConditionOperator} operator
 * @returns {ConditionValue}
 */
function emptyValue(field, operator) {
  if (field.type === "number") return null;
  if (field.type === "timeRange") return ["", ""];
  return field.type === "select" && takesSeveral(operator) ? [] : "";
}

/**
 * @param {ConditionField} field
 * @returns {Condition}
 */
export function newCondition(field) {
  const [operator] = operatorsOf(field);
  return {
    field: field.id,
    operator,
    value: field.defaultValue ?? emptyValue(field, operator),
  };
}

/**
 * @param {ReadonlyArray<ConditionField>} fields
 * @param {ConditionGroup} group
 */
export function nextField(fields, group) {
  const used = new Set(
    group.items.map((item) => (isGroup(item) ? undefined : item.field)),
  );
  return fields.find(({ id }) => !used.has(id)) ?? fields[0];
}

/**
 * @param {Condition} condition
 * @param {ConditionOperator} operator
 * @returns {ConditionValue}
 */
export function valueForOperator({ operator: from, value }, operator) {
  if (takesSeveral(from) === takesSeveral(operator)) return value;
  if (Array.isArray(value)) return value[0] ?? "";
  return value === "" || value === null
    ? []
    : [/** @type {string | number} */ (value)];
}

/**
 * @param {number} step
 * @param {string} value
 */
export function timesOf(step, value) {
  const times = Array.from(
    { length: Math.floor(MINUTES_PER_DAY / step) + 1 },
    (_, index) => {
      const minutes = index * step;
      return [Math.floor(minutes / 60), minutes % 60]
        .map((part) => String(part).padStart(2, "0"))
        .join(":");
    },
  );
  return value && !times.includes(value) ? [...times, value].sort() : times;
}

/**
 * Whether the locale writes AM and PM, or another part of the day.
 * @param {string} locale
 */
export function hasDayPeriod(locale) {
  return !!getDateTimeFormatter(locale, { hour: "numeric" }).resolvedOptions()
    .hour12;
}

/**
 * @param {string} time
 * @param {string} locale
 */
export function timeText(time, locale) {
  // "24:00" ends a day, and a formatter would call it the start of one.
  if (!TIME.test(time) || time === "24:00") return time;
  return getDateTimeFormatter(locale, {
    // "06:00" beside "22:00", but "6:00 AM".
    hour: hasDayPeriod(locale) ? "numeric" : "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  }).format(new Date(`1970-01-01T${time}:00Z`));
}

/** @type {Partial<Record<Intl.DateTimeFormatPartTypes, string>>} */
const DATE_TOKENS = { day: "d", month: "m", year: "Y" };
const DATE_FORMAT_PART = /\\(.)|[Ymd]/g;

/**
 * The `displayFormat` of `DatePicker` for a date in numbers: "d/m/Y" in
 * British English, "d.m.Y" in German.
 * @param {string} locale
 */
export function dateFormatOf(locale) {
  return getDateTimeFormatter(locale, {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    calendar: "gregory",
    timeZone: "UTC",
  })
    .formatToParts(0)
    .map(
      ({ type, value }) =>
        DATE_TOKENS[type] ??
        value.replace(BIDI_MARKS, "").replace(/[a-z\\]/gi, "\\$&"),
    )
    .join("");
}

/**
 * A day as `DatePicker` writes it with `dateFormatOf`: "01/12/2026".
 * @param {string} day
 * @param {string} locale
 */
export function dateInNumbers(day, locale) {
  if (!DAY.test(day)) return day;
  const [Y, m, d] = day.split("-");
  /** @type {Record<string, string>} */
  const parts = { Y, m, d };
  return dateFormatOf(locale).replace(
    DATE_FORMAT_PART,
    (token, literal) => literal ?? parts[token],
  );
}

/**
 * @param {string} day
 * @param {string} locale
 */
function dayText(day, locale) {
  const date = new Date(`${day}T00:00:00Z`);
  if (!DAY.test(day) || Number.isNaN(date.getTime())) return day;
  return getDateTimeFormatter(locale, {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(date);
}

/**
 * @param {import("./condition-model.js").NumberConditionField} field
 * @param {number | null} value
 * @param {string} locale
 * @returns {{ text: string; side: "start" | "end"; isCurrency: boolean }}
 */
export function unitOf({ unit }, value, locale) {
  const text = (typeof unit === "function" ? unit(value) : unit) ?? "";
  const isCurrency = CURRENCY.test(text);
  const isFirst =
    isCurrency &&
    getNumberFormatter(locale, { style: "currency", currency: "EUR" })
      .formatToParts(1)
      .find(({ type }) => type === "currency" || type === "integer")?.type ===
      "currency";
  return { text, side: isFirst ? "start" : "end", isCurrency };
}

/** @type {BoundedFifoCache<string, Intl.ListFormat>} */
const listFormats = new BoundedFifoCache(8);

/**
 * @param {ReadonlyArray<string>} names
 * @param {string} locale
 */
export function joinItems(names, locale) {
  let format = listFormats.get(locale);
  if (!format) {
    format = new Intl.ListFormat(locale, { type: "disjunction" });
    listFormats.set(locale, format);
  }
  return format.format(names);
}

/**
 * @param {ConditionField | undefined} field
 * @param {Condition} condition
 * @param {string} locale
 * @param {ConditionTranslate} translate
 */
export function valueText(field, { value }, locale, translate) {
  if (field?.type === "number" && typeof value === "number") {
    const { text, side } = unitOf(field, value, locale);
    const number = getNumberFormatter(locale, {
      maximumFractionDigits: 20,
    }).format(value);
    if (!text) return number;
    return side === "start" ? `${text}${number}` : `${number} ${text}`;
  }
  if (field?.type === "date" && typeof value === "string") {
    return dayText(value, locale);
  }
  const list = (Array.isArray(value) ? value : [value]).filter(
    (item) => item !== null && item !== "",
  );
  if (field?.type === "timeRange") {
    if (list.length < 2) return "";
    const [from, to] = list.map((time) => timeText(String(time), locale));
    return translate("conditionTimeRange", { from, to });
  }
  const names = new Map(
    field?.type === "select"
      ? itemsOf(field).map(({ id, text }) => [id, text])
      : [],
  );
  return joinItems(
    list.map((id) => names.get(id) ?? String(id)),
    locale,
  );
}

/**
 * @template {{ items?: ReadonlyArray<any> }} T
 * @param {T} tree
 * @param {ConditionPath} path
 * @param {(item: any) => any} change
 * @returns {T}
 */
export function updateAt(tree, [index, ...rest], change) {
  if (index === undefined) return change(tree);
  return {
    ...tree,
    items: tree.items?.map((item, i) =>
      i === index ? updateAt(item, rest, change) : item,
    ),
  };
}

/**
 * @template {{ items?: ReadonlyArray<any> }} T
 * @param {T} tree
 * @param {ConditionPath} path
 * @returns {T}
 */
export function removeAt(tree, [index, ...rest]) {
  const items = (tree.items ?? []).flatMap((item, i) => {
    if (i !== index) return [item];
    if (rest.length === 0) return [];
    const next = removeAt(item, rest);
    return next.items?.length ? [next] : [];
  });
  return { ...tree, items };
}

export function createItemKeys() {
  let count = 0;
  /** @type {ItemKeys | undefined} */
  let keys;

  /**
   * @param {Condition | ConditionGroup} item
   * @param {ItemKeys | undefined} prev
   * @returns {ItemKeys}
   */
  function keysFor(item, prev) {
    const isSameKind = prev && !!prev.items === isGroup(item);
    const key = isSameKind ? prev.key : count++;
    if (!isGroup(item)) return { key };
    return {
      key,
      items: item.items.map((child, index) =>
        keysFor(child, isSameKind ? prev.items?.[index] : undefined),
      ),
    };
  }

  return {
    /** @param {ConditionGroup} value */
    sync(value) {
      keys = keysFor(value, keys);
      return keys;
    },
    /** @param {ConditionPath} path */
    remove(path) {
      if (keys) keys = removeAt(keys, path);
    },
  };
}
