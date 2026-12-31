// @ts-check
import { BoundedFifoCache } from "../utils/bounded-fifo-cache.js";
import { deepEqual } from "../utils/deep-equal.js";
import { getTranslateContext } from "../utils/translate-context.js";
import { ADDRESS_FORMATS, ADDRESS_REGIONS } from "./address-data.js";
import { addressText, textInSentence } from "./address-text.js";

/** @typedef {import("./address-format.js").AddressErrors} AddressErrors */
/** @typedef {import("./address-format.js").AddressField} AddressField */
/** @typedef {import("./address-format.js").AddressLayoutItem} AddressLayoutItem */
/** @typedef {import("./address-format.js").AddressRegion} AddressRegion */
/** @typedef {import("./address-format.js").AddressTextOptions} AddressTextOptions */
/** @typedef {import("./address-format.js").AddressValue} AddressValue */
/** @typedef {import("./address-format.js").CountryFormat} CountryFormat */
/** @typedef {import("./address-text.js").AddressTranslationId} AddressTranslationId */

const FIELDS = /** @type {const} */ ({
  N: "name",
  O: "organization",
  A: "lines",
  D: "dependentLocality",
  C: "locality",
  S: "region",
  Z: "postalCode",
});

/** The fields that depend on the country. */
const COUNTRY_FIELDS = /** @type {const} */ ([
  "dependentLocality",
  "locality",
  "region",
  "postalCode",
]);

/** @type {ReadonlyArray<keyof AddressValue>} */
const ALL_FIELDS = [
  "country",
  "lines",
  "name",
  "organization",
  ...COUNTRY_FIELDS,
];

/** @type {Record<string, AddressTranslationId>} */
const POSTAL_LABELS = {
  postal: "postalCode",
  zip: "zipCode",
  pin: "pinCode",
  postcode: "postcode",
  eircode: "eircode",
  cep: "cep",
};

/** @type {Record<string, AddressTranslationId>} */
const REGION_LABELS = {
  state: "state",
  province: "province",
  prefecture: "prefecture",
  county: "county",
  department: "department",
  emirate: "emirate",
  area: "area",
  do_si: "province",
  oblast: "region",
};

/** @type {Record<string, AddressTranslationId>} */
const LOCALITY_LABELS = {
  city: "city",
  post_town: "townOrCity",
  suburb: "suburb",
  district: "district",
  neighborhood: "neighborhood",
  townland: "townland",
};

const TOKEN = /%([NOADCSZ])/;
const SPACES = /\s+/g;
const SEPARATORS = /[\s-]+/g;

/**
 * For a country that has no data, and before people choose one: autofill can
 * set the country after the postal code.
 */
const NO_DATA = { fmt: "%N%n%O%n%A%n%C %Z" };

/** By the first field: the columns where three don't fit on one line. */
const THREE_NARROW = {
  locality: [12, 8, 4],
  postalCode: [4, 8, 12],
  region: [6, 6, 12],
};

/** No postal code is longer, and a long text never reaches the pattern. */
const MAX_POSTAL_CODE = 16;

/** @type {Map<string, CountryFormat>} */
const formats = new Map();

/** @param {string | undefined} country */
const codeOf = (country) => (country ?? "").toUpperCase();

/**
 * @param {unknown} value
 * @returns {boolean}
 */
const isBlank = (value) =>
  Array.isArray(value)
    ? value.every(isBlank)
    : typeof value !== "string" || value.trim() === "";

/**
 * @param {string | undefined} country
 * @returns {CountryFormat}
 */
export function getCountryFormat(country) {
  const code = codeOf(country);
  const known = ADDRESS_FORMATS[code];
  // A page can hold any text as a country, so only these are kept.
  const key = known ? code : "";
  const cached = formats.get(key);
  if (cached) return cached;

  /** @type {import("./address-data.js").AddressFormat} */
  const data = known ?? NO_DATA;
  /** @type {CountryFormat["lines"]} */
  const lines = data.fmt.split("%n").map((line) =>
    line
      .split(TOKEN)
      .map((part, i) =>
        i % 2
          ? { field: FIELDS[/** @type {keyof typeof FIELDS} */ (part)] }
          : { text: part },
      )
      .filter((part) => "field" in part || part.text),
  );
  const fields = new Set(
    lines.flat().flatMap((part) => ("field" in part ? [part.field] : [])),
  );
  /** @type {CountryFormat} */
  const format = {
    lines,
    fields,
    required: new Set(
      [...(data.require ?? "AC")].map(
        (key) => FIELDS[/** @type {keyof typeof FIELDS} */ (key)],
      ),
    ),
    labels: {
      name: "fullName",
      organization: "company",
      lines: "streetAndNumber",
      dependentLocality: LOCALITY_LABELS[data.subType ?? "suburb"],
      locality: LOCALITY_LABELS[data.localityType ?? "city"],
      region: REGION_LABELS[data.stateType ?? "province"],
      postalCode: POSTAL_LABELS[data.zipType ?? "postal"],
    },
    postalPattern: data.zip ? new RegExp(`^(?:${data.zip})$`) : null,
    postalExample: data.zipex ?? "",
    separator: data.norm,
    regions:
      ADDRESS_REGIONS[code]?.split("~").map((entry) => {
        const [value, text = value] = entry.split("|");
        return { value, text };
      }) ?? null,
  };
  formats.set(key, format);
  return format;
}

/**
 * Write a postal code as its country does: `sw1a1aa` is `SW1A 1AA`, and
 * `123456789` is `12345-6789`. Text that isn't one stays as it is.
 * @param {string | undefined} country
 * @param {string} text
 * @returns {string}
 */
export function normalizePostalCode(country, text) {
  const { postalPattern, separator } = getCountryFormat(country);
  if (!postalPattern || text.length > MAX_POSTAL_CODE) return text;
  const code = text.trim().replace(SPACES, " ").toUpperCase();
  const compact = code.replace(SEPARATORS, "");
  const [place, mark] = separator ?? [0, ""];
  const at = place < 0 ? compact.length + place : place;
  const split =
    at > 0 && at < compact.length
      ? compact.slice(0, at) + mark + compact.slice(at)
      : compact;
  return (
    [split, code, compact].find((written) => postalPattern.test(written)) ??
    text
  );
}

/**
 * @param {string | undefined} country
 * @param {string} text
 */
function isPostalCode(country, text) {
  const { postalPattern } = getCountryFormat(country);
  return (
    !postalPattern || postalPattern.test(normalizePostalCode(country, text))
  );
}

/**
 * The code of a region by its code or name.
 * @param {string | undefined} country
 * @param {string | undefined} text
 * @returns {string | undefined}
 */
export function findRegion(country, text) {
  const wanted = (text ?? "").trim().toLowerCase();
  return getCountryFormat(country).regions?.find(
    (region) =>
      region.value.toLowerCase() === wanted ||
      region.text.toLowerCase() === wanted,
  )?.value;
}

/**
 * The text of a field in another country, or nothing if it doesn't fit.
 * @param {(typeof COUNTRY_FIELDS)[number]} field
 * @param {string} text
 * @param {string | undefined} from
 * @param {string} to
 * @returns {string | undefined}
 */
function moveText(field, text, from, to) {
  if (!getCountryFormat(to).fields.has(field)) return undefined;
  if (field === "postalCode") {
    return isPostalCode(to, text) ? normalizePostalCode(to, text) : undefined;
  }
  if (field !== "region") return text;
  // "WA" is Washington, and Western Australia.
  if (findRegion(from, text)) return undefined;
  return getCountryFormat(to).regions ? findRegion(to, text) : text;
}

/**
 * @param {AddressValue} value
 * @param {string} country
 * @param {Map<string, AddressValue>} kept
 * @returns {AddressValue}
 */
export function switchCountry(value, country, kept) {
  const { fields } = getCountryFormat(country);
  const back = kept.get(codeOf(country)) ?? {};
  /** @type {AddressValue} */
  const dropped = {};
  /** @type {AddressValue} */
  const moved = {};
  for (const field of COUNTRY_FIELDS) {
    const text = value[field] ?? "";
    const next = isBlank(text)
      ? undefined
      : moveText(field, text, value.country, country);
    if (next === undefined && !isBlank(text)) dropped[field] = text;
    const result = next ?? (fields.has(field) ? back[field] : undefined);
    if (result !== undefined) moved[field] = result;
  }
  kept.set(codeOf(value.country), dropped);
  const { dependentLocality, locality, region, postalCode, ...rest } = value;
  return { ...rest, country, ...moved };
}

/**
 * @param {AddressValue} a
 * @param {AddressValue} b
 */
export function changedFields(a, b) {
  return ALL_FIELDS.filter(
    (field) =>
      !(isEmpty(a[field]) && isEmpty(b[field])) &&
      !deepEqual(a[field], b[field]),
  );
}

/** @param {unknown} value */
const isEmpty = (value) =>
  value == null || value === "" || (Array.isArray(value) && !value.length);

/** @type {BoundedFifoCache<string, Intl.DisplayNames | null>} */
const displayNames = new BoundedFifoCache(16);

/**
 * @param {string} country
 * @param {string} locale
 * @returns {string}
 */
function countryName(country, locale) {
  let names = displayNames.get(locale);
  if (names === undefined) {
    try {
      names = new Intl.DisplayNames(locale, { type: "region" });
    } catch {
      names = null;
    }
    displayNames.set(locale, names);
  }
  try {
    return names?.of(country) ?? country;
  } catch {
    return country;
  }
}

/**
 * @param {string} country Is in the list in any case.
 * @param {string} locale
 * @param {ReadonlyArray<string>} [countries]
 * @returns {AddressRegion[]}
 */
export function countryOptions(
  country,
  locale,
  countries = Object.keys(ADDRESS_FORMATS),
) {
  const codes = new Set([...countries, country].map(codeOf).filter(Boolean));
  return [...codes]
    .map((value) => ({ value, text: countryName(value, locale) }))
    .sort((a, b) => a.text.localeCompare(b.text, locale));
}

/**
 * The fields of a country's form in order, each with its place in a grid of
 * 12 columns. Those on one line of the written address are on one row.
 * @param {string | undefined} country
 * @param {{ include?: ReadonlyArray<"name" | "organization">, fluid?: boolean, lineCount?: number }} options
 * @returns {AddressLayoutItem[]}
 */
export function layoutFields(
  country,
  { include = [], fluid = false, lineCount = 0 },
) {
  const { lines, regions } = getCountryFormat(country);
  const rows = lines
    .map((line) =>
      line.flatMap((part) =>
        "field" in part &&
        ((part.field !== "name" && part.field !== "organization") ||
          include.includes(part.field))
          ? [part.field]
          : [],
      ),
    )
    .filter((row) => row.length > 0);

  // A town alone on its line is on the row of the postal code after it.
  const town = rows.findIndex(
    ([field, more], i) =>
      field === "locality" &&
      !more &&
      rows[i + 1]?.length === 1 &&
      rows[i + 1][0] === "postalCode",
  );
  if (town >= 0) rows.splice(town, 2, ["locality", "postalCode"]);

  return rows.flatMap((row) => {
    if (row[0] === "lines") {
      return Array.from({ length: Math.max(2, lineCount) }, (_, index) => ({
        key: index ? `lines-${index}` : `${row[0]}`,
        field: /** @type {AddressField} */ ("lines"),
        index,
        column: "1 / span 12",
        narrowColumn: "1 / span 12",
      }));
    }
    const spans = rowSpans(row, !!regions, fluid);
    const narrow =
      row.length === 3
        ? THREE_NARROW[/** @type {keyof typeof THREE_NARROW} */ (row[0])]
        : spans;
    return row.map((field, i) => {
      const start = i === 0 ? 1 : "auto";
      return {
        key: field,
        field,
        index: 0,
        column: `${start} / span ${spans[i]}`,
        narrowColumn: `${start} / span ${narrow[i]}`,
      };
    });
  });
}

/**
 * How many of the 12 columns each field of a row gets. The names of regions
 * in a list need more room than a typed one.
 * @param {AddressField[]} row
 * @param {boolean} hasRegions
 * @param {boolean} fluid
 * @returns {number[]}
 */
function rowSpans(row, hasRegions, fluid) {
  if (row.length === 3) {
    if (!row.includes("postalCode")) return [4, 4, 4];
    const spans = { locality: 4, region: 5, postalCode: 3 };
    return row.map((field) => spans[/** @type {keyof typeof spans} */ (field)]);
  }
  if (row.length === 1) return [!fluid && row[0] === "postalCode" ? 4 : 12];
  const isEven =
    !row.includes("locality") || (hasRegions && row.includes("region"));
  if (isEven) return [6, 6];
  return row.map((field) => (field === "locality" ? 8 : 4));
}

/**
 * @param {AddressValue | null | undefined} value
 * @param {AddressTextOptions} [options]
 * @returns {AddressErrors}
 */
export function validateAddress(value, { include, translateWithId } = {}) {
  const address = value ?? {};
  const format = getCountryFormat(address.country);
  /** @param {AddressTranslationId} fieldId */
  const enter = (fieldId) =>
    addressText(
      "enterField",
      { field: textInSentence(fieldId, translateWithId), fieldId },
      translateWithId,
    );
  /** @type {AddressErrors} */
  const errors = {};
  if (isBlank(address.country)) errors.country = enter("country");
  for (const field of format.fields) {
    const isNeeded =
      format.required.has(field) ||
      (field === "name" && include?.includes("name"));
    if (isNeeded && isBlank(address[field])) {
      errors[field] = enter(format.labels[field]);
    }
  }
  const { postalCode = "", region = "" } = address;
  if (
    format.fields.has("postalCode") &&
    !isBlank(postalCode) &&
    !isPostalCode(address.country, postalCode)
  ) {
    errors.postalCode = addressText(
      "enterLike",
      { example: format.postalExample },
      translateWithId,
    );
  }
  if (
    format.regions &&
    !isBlank(region) &&
    !findRegion(address.country, region)
  ) {
    errors.region = enter(format.labels.region);
  }
  return errors;
}

/**
 * @param {string} path
 * @param {AddressTextOptions} [options]
 * @returns {Record<string, import("../Form/create-form.js").FormRule<any, any>>}
 */
export function addressRules(path, options = {}) {
  const translateWithId = options.translateWithId ?? contextTranslate();
  return Object.fromEntries(
    ALL_FIELDS.map((field) => [
      `${path}.${field}`,
      (_, __, { parent }) =>
        validateAddress(parent, { ...options, translateWithId })[field],
    ]),
  );
}

function contextTranslate() {
  try {
    return getTranslateContext();
  } catch {
    // Called outside of a component.
    return undefined;
  }
}

/**
 * @param {AddressValue | null | undefined} value
 * @param {{ locale?: string }} [options]
 * @returns {string[]}
 */
export function formatAddress(value, { locale = "en" } = {}) {
  const address = value ?? {};
  const code = codeOf(address.country);
  const written = getCountryFormat(code).lines.flatMap((line) => {
    if (line.some((part) => "field" in part && part.field === "lines")) {
      return (address.lines ?? []).map((text) => text.trim());
    }
    let text = "";
    let between = "";
    let isFirst = true;
    for (const part of line) {
      if ("text" in part) {
        between = part.text;
        continue;
      }
      const entry = /** @type {string | undefined} */ (address[part.field]);
      if (!isBlank(entry)) {
        // Without a state, "Cupertino, CA 95014" is "Cupertino 95014".
        text += (text || isFirst ? between : "") + entry?.trim();
        between = "";
      }
      isFirst = false;
    }
    return [text];
  });
  return [...written, code && countryName(code, locale)].filter(Boolean);
}
