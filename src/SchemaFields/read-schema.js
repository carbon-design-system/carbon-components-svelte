// @ts-check

import { getIn } from "../Form/form-path.js";

/**
 * @typedef {Record<string, any>} Schema
 * @typedef {import("./read-schema.js").ReadSchemaTexts} Texts
 * @typedef {import("./read-schema.js").SchemaFieldNode} PublicNode
 */

/**
 * @typedef {Object} OwnNode
 * @property {string} property The name in the schema.
 * @property {string} key The name in the form's values. `createForm` reads a
 *  dot as a path, and ids are made of it.
 * @property {boolean} listed In the schema's `required`, also when it can be
 *  `null`.
 * @property {boolean} nullable
 * @property {any[] | undefined} kinds The choices of the `oneOf` it is in.
 * @property {Node[]} children
 * @property {any} initial What it starts with.
 * @property {string | undefined} rowName What a row is called in a message.
 *  `undefined` for "row".
 *
 * @typedef {Omit<PublicNode, "children"> & OwnNode} Node
 */

/**
 * @typedef {Object} Extra
 * @property {any} kind The choice of the `oneOf` the keys came with.
 * @property {Record<string, any>} data
 */

/** Keys of an object that the form has no field for. They go back with it. */
const EXTRA = Symbol("extra");

const EMAIL = /^\S+@\S+\.\S+$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const INDEX = /^\d+$/;
const NOT_IN_KEY = /[^\p{L}\p{N}_]/gu;

/** @param {string} value */
function isDate(value) {
  if (!DATE.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

/** @param {string} value */
function isUri(value) {
  try {
    return Boolean(new URL(value));
  } catch {
    return false;
  }
}

/** @type {Record<string, { test: (value: string) => boolean, example?: string }>} */
const FORMATS = {
  date: { test: isDate, example: "2026-01-31" },
  email: { test: (value) => EMAIL.test(value), example: "name@example.com" },
  password: { test: () => true },
  uri: { test: isUri, example: "https://example.com" },
};

/** They say something about a field, and limit nothing. */
const NOTES = [
  "$anchor",
  "$comment",
  "$defs",
  "$id",
  "$schema",
  "default",
  "definitions",
  "deprecated",
  "description",
  "discriminator",
  "examples",
  "readOnly",
  "title",
  "type",
  "writeOnly",
];

const TEXT_WORDS = ["format", "maxLength", "minLength", "pattern"];
const LIST_WORDS = ["items", "maxItems", "minItems"];

/** @type {Record<PublicNode["kind"], string[]>} */
const WORDS = {
  text: TEXT_WORDS,
  number: [
    "exclusiveMaximum",
    "exclusiveMinimum",
    "maximum",
    "minimum",
    "multipleOf",
  ],
  boolean: ["const"],
  const: ["const", "enum"],
  choice: ["anyOf", "enum", "format", "oneOf"],
  choices: [...LIST_WORDS, "uniqueItems"],
  tags: [...LIST_WORDS, "uniqueItems"],
  rows: LIST_WORDS,
  group: ["additionalProperties", "properties", "required"],
};

/** A schema, or a part of one, that no field can stand for. */
class Unreadable extends Error {}

/**
 * @param {any} value
 * @returns {value is Record<string, any>}
 */
function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

/**
 * @param {any} object
 * @param {string} key
 */
function own(object, key) {
  return isObject(object) && Object.hasOwn(object, key)
    ? object[key]
    : undefined;
}

/** @param {any} value */
function isEmpty(value) {
  if (typeof value === "string") return value.trim() === "";
  return value == null || (Array.isArray(value) && value.length === 0);
}

/**
 * @param {any} a
 * @param {any} b
 */
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** @param {any} schema */
const isNull = (schema) => isObject(schema) && schema.type === "null";

/**
 * @param {any[]} list
 * @returns {PublicNode["choices"] | undefined}
 */
function toChoices(list) {
  const usable = list.every(
    ({ value }) => typeof value === "string" || typeof value === "number",
  );
  return usable && list.length > 0 ? list : undefined;
}

/**
 * @param {Schema} schema
 * @returns {PublicNode["choices"] | undefined}
 */
function choicesOf(schema) {
  if (Array.isArray(schema.enum)) {
    return toChoices(
      schema.enum.map((value) => ({ value, text: String(value) })),
    );
  }
  const list = schema.oneOf ?? schema.anyOf;
  if (!Array.isArray(list) || !list.every((s) => isObject(s) && "const" in s)) {
    return undefined;
  }
  return toChoices(
    list.map((s) => ({ value: s.const, text: s.title ?? String(s.const) })),
  );
}

/**
 * @param {string | undefined} source
 * @returns {RegExp | undefined}
 */
function toPattern(source) {
  if (source === undefined) return undefined;
  for (const flags of ["u", ""]) {
    try {
      return new RegExp(source, flags);
    } catch {
      // Older patterns escape characters that the "u" flag refuses.
    }
  }
  return undefined;
}

/**
 * The limits of a number, both included. Only whole numbers have a next one.
 * @param {Schema} schema
 */
function rangeOf(schema) {
  const whole = schema.type === "integer";
  const { exclusiveMinimum: above, exclusiveMaximum: below } = schema;
  const min = [
    schema.minimum,
    whole && typeof above === "number" ? above + 1 : undefined,
  ].filter((limit) => typeof limit === "number");
  const max = [
    schema.maximum,
    whole && typeof below === "number" ? below - 1 : undefined,
  ].filter((limit) => typeof limit === "number");
  return {
    min: min.length > 0 ? Math.max(...min) : undefined,
    max: max.length > 0 ? Math.min(...max) : undefined,
  };
}

/** @type {Texts} */
const TEXTS = {
  requiredText: (label) => `Enter a value for ${label}.`,
  chooseText: (label) => `Choose a value for ${label}.`,
  checkText: (label) => `Check ${label}.`,
  addText: (itemName) => `Add at least one ${itemName}.`,
  countText: (label, min, max) =>
    max === undefined
      ? `${label} must have at least ${min}.`
      : `${label} can have up to ${max}.`,
  rangeText: (label, min, max) => {
    if (max === undefined) return `${label} must be ${min} or more.`;
    if (min === undefined) return `${label} must be ${max} or less.`;
    return `${label} must be ${min} to ${max}.`;
  },
  wholeNumberText: (label) => `${label} must be a whole number.`,
  lengthText: (label, min, max) =>
    max === undefined
      ? `${label} must have at least ${min} characters.`
      : `${label} can have up to ${max} characters.`,
  formatText: (label, example) =>
    example === undefined
      ? `${label} doesn't have the right format.`
      : `Enter ${label} like ${example}.`,
  entryFormatText: (entry) => `${entry} doesn't have the right format.`,
  placeText: (label, number, itemName = "row") =>
    `${label} in ${itemName} ${number}`,
};

/**
 * Read a JSON Schema into what `createForm` and `SchemaFields` take.
 *
 * @param {Schema} schema
 * @param {import("./read-schema.js").ReadSchemaOptions} [options]
 * @returns {import("./read-schema.js").ReadSchemaResult}
 */
export function readSchema(schema, { ui = {}, rows = [], ...texts } = {}) {
  /** @type {import("./read-schema.js").UnsupportedKeyword[]} */
  const unsupported = [];
  /** @type {Record<string, string>} */
  const labels = {};
  /** @type {Record<string, any>} */
  const required = {};
  /** @type {Record<string, any>} */
  const rules = {};
  /** @type {Record<string, any>} */
  const when = {};
  /** The field that chooses between the schemas of the root's `oneOf`.
   * @type {Node | undefined} */
  let tag;

  /**
   * @param {string} name
   * @param {string} keyword
   * @param {boolean} isRequired
   */
  function report(name, keyword, isRequired) {
    if (!unsupported.some((u) => u.name === name && u.keyword === keyword)) {
      unsupported.push({ name, keyword, required: isRequired });
    }
  }

  /**
   * @param {string} ref
   * @returns {any}
   */
  function lookUp(ref) {
    if (ref !== "#" && !ref.startsWith("#/")) return undefined;
    /** @type {any} */
    let found = schema;
    for (const part of ref.split("/").slice(1)) {
      const key = decodeURIComponent(part)
        .replaceAll("~1", "/")
        .replaceAll("~0", "~");
      found = Array.isArray(found) ? found[Number(key)] : own(found, key);
    }
    return found;
  }

  /**
   * @param {Schema} target
   * @param {Schema} part
   * @returns {Schema}
   */
  function combine(target, part) {
    /** @type {Schema} */
    const all = { ...target };
    for (const [word, value] of Object.entries(part)) {
      if (!(word in all)) all[word] = value;
      else if (word === "required") {
        all.required = [...new Set([...all.required, ...value])];
      } else if (word === "properties") {
        all.properties = combineProperties(all.properties, value);
      } else if (
        (!NOTES.includes(word) || word === "type") &&
        !same(all[word], value)
      ) {
        throw new Unreadable("allOf");
      }
    }
    return all;
  }

  /**
   * @param {Record<string, Schema>} a
   * @param {Record<string, Schema>} b
   */
  function combineProperties(a, b) {
    for (const name of Object.keys(b)) {
      const twin = own(a, name);
      if (twin !== undefined && !same(twin, b[name])) {
        throw new Unreadable("allOf");
      }
    }
    return { ...a, ...b };
  }

  /**
   * The schema with its `$ref` and `allOf` in place, and without `null`.
   * @param {any} source
   * @param {ReadonlyArray<string>} trail The refs around it.
   * @returns {{ schema: Schema, nullable: boolean, trail: ReadonlyArray<string> }}
   */
  function flatten(source, trail) {
    if (!isObject(source)) return { schema: {}, nullable: false, trail };
    let { $ref: ref, allOf = [], ...flat } = source;
    let nullable = false;
    let refs = trail;

    /** @param {any} part */
    const include = (part) => {
      const inner = flatten(part, refs);
      flat = combine(flat, inner.schema);
      nullable ||= inner.nullable;
      refs = inner.trail;
    };
    if (ref !== undefined) {
      const target = lookUp(ref);
      if (!isObject(target) || trail.includes(ref)) {
        throw new Unreadable("$ref");
      }
      refs = [...trail, ref];
      include(target);
    }
    for (const part of allOf) include(part);

    if (Array.isArray(flat.type)) {
      const types = flat.type.filter((/** @type {string} */ t) => t !== "null");
      nullable ||= types.length < flat.type.length;
      if (types.length !== 1) throw new Unreadable("type");
      flat = { ...flat, type: types[0] };
    }
    if (flat.enum?.includes(null)) {
      nullable = true;
      flat = {
        ...flat,
        enum: flat.enum.filter((/** @type {any} */ value) => value !== null),
      };
    }
    for (const word of ["anyOf", "oneOf"]) {
      const { [word]: list, ...rest } = flat;
      if (!Array.isArray(list) || !list.some(isNull)) continue;
      nullable = true;
      const others = list.filter((s) => !isNull(s));
      flat = others.length === 1 ? rest : { ...rest, [word]: others };
      if (others.length === 1) include(others[0]);
    }
    return { schema: flat, nullable, trail: refs };
  }

  /**
   * @param {Schema} s
   * @param {boolean} isRequired
   * @param {ReadonlyArray<string>} trail
   * @returns {PublicNode["kind"]}
   */
  function kindOf(s, isRequired, trail) {
    if (s.const !== undefined) {
      const isConsent = s.const === true && isRequired && s.type === "boolean";
      return isConsent ? "boolean" : "const";
    }
    if (choicesOf(s)) return "choice";
    if (s.enum) throw new Unreadable("enum");
    if (s.type === "object" || (!s.type && s.properties)) {
      if (isObject(s.properties)) return "group";
      throw new Unreadable(s.oneOf ? "oneOf" : s.anyOf ? "anyOf" : "type");
    }
    if (s.type === "array") {
      const { schema: items } = flatten(s.items, trail);
      if (choicesOf(items)) return s.uniqueItems ? "choices" : "tags";
      if (isObject(items.properties)) return "rows";
      if (items.type === "string") return "tags";
      throw new Unreadable("items");
    }
    if (s.type === "number" || s.type === "integer") return "number";
    if (s.type === "boolean") return "boolean";
    if (s.type === "string") return "text";
    if (!s.type && TEXT_WORDS.some((word) => word in s)) return "text";
    throw new Unreadable(s.oneOf ? "oneOf" : s.anyOf ? "anyOf" : "type");
  }

  /**
   * Report the keywords that are there and limit nothing in the form.
   * @param {string} name
   * @param {PublicNode["kind"]} kind
   * @param {Schema} s
   * @param {boolean} isRequired
   * @param {ReadonlyArray<string>} [more] Keywords read elsewhere.
   */
  function checkWords(name, kind, s, isRequired, more = []) {
    for (const word of Object.keys(s)) {
      const known =
        [...NOTES, ...WORDS[kind], ...more].includes(word) ||
        word.startsWith("x-");
      const unread =
        (word === "pattern" && !toPattern(s.pattern)) ||
        (word === "format" && kind === "text" && !own(FORMATS, s.format)) ||
        (word === "default" && kind === "group") ||
        (word === "multipleOf" && s.multipleOf !== 1) ||
        (word.startsWith("exclusive") && s.type !== "integer") ||
        (word === "additionalProperties" && isObject(s[word]));
      if (!known || unread) report(name, word, isRequired);
    }
  }

  /**
   * @param {Schema} parent A schema with `properties`.
   * @param {string} prefix The place of `parent`, by the schema's names.
   * @param {any[] | undefined} kinds
   * @param {ReadonlyArray<string>} trail
   * @param {string} [skip]
   * @returns {Node[]}
   */
  function build(parent, prefix, kinds, trail, skip) {
    /** @type {Node[]} */
    const nodes = [];
    for (const [property, source] of Object.entries(parent.properties ?? {})) {
      if (property === skip) continue;
      const name = prefix === "" ? property : `${prefix}.${property}`;
      const listed = Boolean(parent.required?.includes(property));
      try {
        nodes.push(buildNode(property, name, source, listed, kinds, trail));
      } catch (error) {
        if (!(error instanceof Unreadable)) throw error;
        report(name, error.message, listed);
      }
    }
    return nodes;
  }

  /**
   * @param {string} property
   * @param {string} name
   * @param {any} source
   * @param {boolean} listed
   * @param {any[] | undefined} kinds
   * @param {ReadonlyArray<string>} trail
   * @returns {Node}
   */
  function buildNode(property, name, source, listed, kinds, trail) {
    const { schema: s, nullable, trail: refs } = flatten(source, trail);
    const kind = kindOf(s, listed, refs);
    checkWords(name, kind, s, listed);
    const items =
      kind === "rows" || kind === "tags" || kind === "choices"
        ? flatten(s.items, refs)
        : undefined;
    /** @type {Node[]} */
    let children = [];
    if (kind === "group") children = build(s, name, kinds, refs);
    if (items && kind === "rows") {
      children = build(items.schema, `${name}.*`, undefined, items.trail);
    }
    if (items) {
      checkWords(
        `${name}.*`,
        kind === "rows" ? "group" : kind === "choices" ? "choice" : "text",
        items.schema,
        listed,
        kind === "tags" ? ["enum"] : [],
      );
    }
    const settings = own(ui, name) ?? {};
    const isSimple = children.every(
      (child) =>
        child.widget !== "textarea" &&
        !["group", "rows", "choices"].includes(child.kind),
    );
    const drawn = children.filter((child) => child.kind !== "const");
    return {
      property,
      key: property,
      name,
      path: "",
      kind,
      schema: items && kind !== "rows" ? { ...s, items: items.schema } : s,
      label: settings.labelText ?? s.title ?? property,
      helperText: settings.helperText ?? s.description ?? "",
      required: listed && !nullable && !s.readOnly,
      readonly: Boolean(s.readOnly),
      widget: settings.widget ?? s.format,
      props: settings.props ?? {},
      choices: choicesOf(s) ?? (items && choicesOf(items.schema)) ?? [],
      itemName: items?.schema.title ?? "item",
      layout: isSimple && drawn.length <= 3 ? "row" : "stack",
      listed,
      nullable,
      kinds,
      children,
      initial: undefined,
      blank: undefined,
      rowName: undefined,
    };
  }

  /**
   * Put the fields of one kind among those of the others. A field that is the
   * same in two kinds is one field, and keeps what was typed in it. Each kind
   * keeps the order of its own schema.
   * @param {Node[]} list
   * @param {Node[]} nodes
   */
  function mergeKind(list, nodes) {
    let at = 0;
    for (const node of nodes) {
      const index = list.findIndex((other) => isTwin(other, node));
      if (index < 0) {
        // After the others, so that the first kind gets the plain names.
        while (at < list.length && !nodes.some((n) => isTwin(list[at], n))) {
          at += 1;
        }
        list.splice(at, 0, node);
        at += 1;
        continue;
      }
      const twin = list[index];
      twin.kinds = [...(twin.kinds ?? []), ...(node.kinds ?? [])];
      if (twin.kind === "group") mergeKind(twin.children, node.children);
      at = Math.max(at, index + 1);
    }
  }

  /**
   * @param {Node} a
   * @param {Node} b
   */
  function isTwin(a, b) {
    if (a.name !== b.name || a.kind !== b.kind || a.listed !== b.listed) {
      return false;
    }
    if (a.kind !== "group") return same(a.schema, b.schema);
    return (
      a.label === b.label &&
      a.helperText === b.helperText &&
      a.nullable === b.nullable
    );
  }

  /**
   * @param {Schema} root
   * @param {ReadonlyArray<string>} trail
   * @returns {Node[]}
   */
  function buildRoot(root, trail) {
    const word = root.oneOf ? "oneOf" : "anyOf";
    /** @type {Array<ReturnType<typeof flatten>>} */
    const branches = (Array.isArray(root[word]) ? root[word] : []).map(
      (/** @type {any} */ branch) => flatten(branch, trail),
    );
    /** @param {string} name */
    const valuesOf = (name) =>
      branches.map(({ schema: s }) => {
        const property = own(s.properties, name);
        return (
          property?.const ??
          (property?.enum?.length === 1 ? property.enum[0] : undefined)
        );
      });
    const tagName = Object.keys(branches[0]?.schema.properties ?? {}).find(
      (name) => {
        const values = valuesOf(name);
        return (
          !values.includes(undefined) && new Set(values).size === values.length
        );
      },
    );
    checkWords("", "group", root, true, tagName === undefined ? [] : [word]);
    if (tagName === undefined) return build(root, "", undefined, trail);

    const values = valuesOf(tagName);
    /** @type {Schema} */
    const base = own(root.properties, tagName) ?? {};
    const { schema: s } = flatten(base, trail);
    const { enum: _enum, oneOf: _oneOf, ...rest } = s;
    const nodes = build(root, "", undefined, trail, tagName);
    tag = buildNode(
      tagName,
      tagName,
      {
        ...rest,
        oneOf: branches.map(({ schema: branch }, i) => ({
          const: values[i],
          title: branch.title ?? String(values[i]),
        })),
      },
      true,
      undefined,
      trail,
    );
    /** @type {Node[]} */
    const ofKinds = [];
    branches.forEach(({ schema: branch, trail: refs }, i) => {
      checkWords("", "group", branch, true);
      mergeKind(ofKinds, build(branch, "", [values[i]], refs, tagName));
    });
    const before = Object.keys(root.properties ?? {});
    const at = before.includes(tagName)
      ? nodes.filter(
          (node) => before.indexOf(node.property) < before.indexOf(tagName),
        ).length
      : nodes.length;
    nodes.splice(at, 0, tag, ...ofKinds);
    return nodes;
  }

  /**
   * @param {string} name
   * @param {Set<string>} taken
   */
  function toKey(name, taken) {
    let key = name.replace(NOT_IN_KEY, "_");
    if (key === "" || INDEX.test(key) || key === "__proto__") key = `_${key}`;
    while (taken.has(key)) key += "_";
    taken.add(key);
    return key;
  }

  /**
   * @param {keyof Texts} text
   * @param {Node} node
   * @param {string} path
   * @param {any[]} [args]
   * @returns {string}
   */
  function say(text, node, path, args = []) {
    const words = own(ui, node.name)?.[text];
    if (typeof words === "string") return words;
    const make = /** @type {(...args: any[]) => string} */ (
      words ?? texts[text] ?? TEXTS[text]
    );
    return make(placed(node, path), ...args);
  }

  /**
   * The label, and which row it is in: a summary lists the errors of all.
   * @param {Node} node
   * @param {string} path
   */
  function placed(node, path) {
    const index = path
      .split(".")
      .slice(0, -1)
      .reverse()
      .find((part) => INDEX.test(part));
    if (index === undefined) return node.label;
    const placeText = texts.placeText ?? TEXTS.placeText;
    return placeText(node.label, Number(index) + 1, node.rowName);
  }

  /**
   * @param {Node} node
   * @param {any} value
   * @param {string} path
   * @returns {string}
   */
  function check(node, value, path) {
    const { schema: s, kind } = node;
    if (isEmpty(value)) return "";
    if (kind === "boolean") {
      return s.const === true && value !== true
        ? say("checkText", node, path)
        : "";
    }
    if (kind === "number") {
      if ((s.type === "integer" || s.multipleOf === 1) && value % 1 !== 0) {
        return say("wholeNumberText", node, path);
      }
      const { min, max } = rangeOf(s);
      return value < (min ?? value) || value > (max ?? value)
        ? say("rangeText", node, path, [min, max])
        : "";
    }
    if (kind === "text") {
      // JSON Schema counts characters, not the two halves of an emoji.
      const { length } = [...value];
      if (length < (s.minLength ?? 0)) {
        return say("lengthText", node, path, [s.minLength]);
      }
      if (length > (s.maxLength ?? length)) {
        return say("lengthText", node, path, [undefined, s.maxLength]);
      }
      return hasFormat(s, value)
        ? ""
        : say("formatText", node, path, [exampleOf(s)]);
    }
    if (kind === "tags" || kind === "choices" || kind === "rows") {
      const { length } = value;
      if (length < (s.minItems ?? 0)) {
        return say("countText", node, path, [s.minItems]);
      }
      if (length > (s.maxItems ?? length)) {
        return say("countText", node, path, [undefined, s.maxItems]);
      }
      const wrong =
        kind === "tags" &&
        value.find((/** @type {string} */ entry) => !fits(s.items, entry));
      if (wrong) {
        const words = own(ui, node.name)?.entryFormatText;
        const make = words ?? texts.entryFormatText ?? TEXTS.entryFormatText;
        return typeof make === "string" ? make : make(wrong);
      }
    }
    return "";
  }

  /**
   * @param {Schema} s
   * @param {string} value
   */
  function hasFormat(s, value) {
    const isRight = own(FORMATS, s.format)?.test ?? (() => true);
    return isRight(value) && (toPattern(s.pattern)?.test(value) ?? true);
  }

  /**
   * @param {Schema} s
   * @param {string} entry
   */
  function fits(s, entry) {
    const { length } = [...entry];
    return (
      hasFormat(s, entry) &&
      length >= (s.minLength ?? 0) &&
      length <= (s.maxLength ?? length) &&
      (!s.enum || s.enum.includes(entry))
    );
  }

  /** @param {Schema} s */
  const exampleOf = (s) =>
    s.examples?.[0] ??
    (s.pattern === undefined ? own(FORMATS, s.format)?.example : undefined);

  /**
   * @param {Node} node
   * @param {any} value
   */
  function startOf(node, value) {
    const { kind, choices } = node;
    if (kind === "choice") {
      return choices.some((choice) => choice.value === value) ? value : "";
    }
    if (kind === "choices" || kind === "tags") {
      return Array.isArray(value) ? value : [];
    }
    if (kind === "boolean") return value ?? false;
    return value ?? (kind === "number" ? null : "");
  }

  /**
   * Name the fields, and make their rules.
   * @param {Node[]} list
   * @param {string} prefix
   * @param {Node | undefined} parent
   * @param {ReadonlyArray<Node>} optional The optional groups around.
   * @returns {Record<string, any>} The values they start with.
   */
  function settle(list, prefix, parent, optional) {
    const taken = new Set();
    /** @type {Record<string, any>} */
    const start = {};
    for (const node of list) {
      node.key = toKey(node.property, taken);
      const path = prefix === "" ? node.key : `${prefix}.${node.key}`;
      node.path = path;
      if (node.kind === "const") continue;
      labels[path] = node.label;
      node.initial = settleOne(node, path, optional);
      start[node.key] = node.initial;
      const { kinds } = node;
      if (kinds && kinds.length < (parent?.kinds ?? allKinds()).length) {
        when[path] = (/** @type {any} */ values) =>
          kinds.includes(kindIn(values));
      }
    }
    return start;
  }

  const allKinds = () => tag?.choices.map(({ value }) => value) ?? [];

  /** @param {any} values */
  const kindIn = (values) => (tag ? values?.[tag.key] : undefined);

  /**
   * @param {Node} node
   * @param {string} path
   * @param {ReadonlyArray<Node>} optional
   */
  function settleOne(node, path, optional) {
    const { kind, schema: s } = node;
    if (node.readonly) {
      for (const child of node.children) {
        child.readonly = true;
        child.required = false;
      }
    }
    if (kind === "group") {
      for (const child of node.children) child.rowName = node.rowName;
      return settle(
        node.children,
        path,
        node,
        node.required ? optional : [...optional, node],
      );
    }
    if (!node.readonly) {
      rules[path] = (
        /** @type {any} */ value,
        /** @type {any} */ _values,
        /** @type {{ path: string }} */ context,
      ) => check(node, value, context.path);
      const message = requiredText(node);
      if (message) {
        required[path] = (
          /** @type {any} */ values,
          /** @type {{ path: string }} */ context,
        ) =>
          optional.some((group) => isLeftOut(group, values, context.path))
            ? ""
            : message(context.path);
      }
    }
    if (kind === "rows") {
      for (const child of node.children) {
        child.rowName = node.layout === "row" ? undefined : node.itemName;
      }
      // The groups around a list don't make its rows optional.
      const blank = settle(node.children, `${path}.*`, undefined, []);
      node.blank = blank;
      if (Array.isArray(s.default)) {
        return s.default.map((row) =>
          dataToGroup(node.children, row, undefined, false),
        );
      }
      return Array.from(
        { length: node.required ? (s.minItems ?? 0) : 0 },
        () => ({
          ...blank,
        }),
      );
    }
    return startOf(node, s.default);
  }

  /**
   * @param {Node} node
   * @returns {((path: string) => string) | undefined}
   */
  function requiredText(node) {
    if (!node.required) return undefined;
    const { kind, schema: s } = node;
    // `required` in a schema means that the key is there. `false` and an
    // empty list are answers.
    if (kind === "boolean") {
      return s.const === true
        ? (path) => say("checkText", node, path)
        : undefined;
    }
    if (kind === "rows" || kind === "tags" || kind === "choices") {
      if (!s.minItems) return undefined;
      if (kind === "choices") return (path) => say("chooseText", node, path);
      if (kind === "tags") return (path) => say("requiredText", node, path);
      return () => {
        const words = own(ui, node.name)?.addText;
        const make = words ?? texts.addText ?? TEXTS.addText;
        return typeof make === "string"
          ? make
          : make(node.itemName.toLowerCase());
      };
    }
    return (path) =>
      say(kind === "choice" ? "chooseText" : "requiredText", node, path);
  }

  /**
   * @param {Node} group
   * @param {any} values
   * @param {string} path The path of a field in it.
   */
  function isLeftOut(group, values, path) {
    const { length } = group.path.split(".");
    const groupPath = path.split(".").slice(0, length).join(".");
    return isBlankGroup(group, getIn(values, groupPath), kindIn(values));
  }

  /**
   * Whether an optional group has nothing in it but what it starts with. One
   * that was in the data is only blank once its fields are empty.
   * @param {Node} group
   * @param {any} value
   * @param {any} kind
   * @returns {boolean}
   */
  function isBlankGroup(group, value, kind) {
    const wasThere = isObject(value) && EXTRA in value;
    const extra = /** @type {any} */ (value)?.[EXTRA];
    if (wasThere && Object.keys(extra.data).length > 0) return false;
    return group.children.every((child) => {
      const inner = value?.[child.key];
      if (child.kind === "const" || !isActive(child, kind)) return true;
      if (child.kind === "group") return isBlankGroup(child, inner, kind);
      if (isEmpty(inner) || inner === false) return true;
      return !wasThere && same(inner, child.initial);
    });
  }

  /**
   * @param {Node} node
   * @param {any} kind
   */
  const isActive = (node, kind) => !node.kinds || node.kinds.includes(kind);

  /**
   * @param {Node} node
   * @param {any} value
   * @param {any} kind
   * @returns {any} `undefined` to leave it out.
   */
  function valueToData(node, value, kind) {
    const nothing = node.listed && node.nullable ? null : undefined;
    if (node.kind === "const") return node.schema.const;
    if (node.kind === "group") {
      return !node.required && isBlankGroup(node, value, kind)
        ? nothing
        : groupToData(node.children, value, kind);
    }
    if (isEmpty(value)) {
      return Array.isArray(value) && node.listed && !node.nullable
        ? []
        : nothing;
    }
    if (node.kind === "rows") {
      return value.map((/** @type {any} */ row) =>
        groupToData(node.children, row, kind),
      );
    }
    return value;
  }

  /**
   * @param {Node[]} list
   * @param {any} values
   * @param {any} kind
   * @returns {Record<string, any>}
   */
  function groupToData(list, values, kind) {
    /** @type {Array<[string, any]>} */
    const entries = [];
    for (const node of list) {
      if (!isActive(node, kind)) continue;
      const data = valueToData(node, values?.[node.key], kind);
      if (data !== undefined) entries.push([node.property, data]);
    }
    /** @type {Extra | undefined} */
    const extra = values?.[EXTRA];
    if (extra && same(extra.kind, kind)) {
      entries.push(...Object.entries(extra.data));
    }
    return Object.fromEntries(entries);
  }

  /**
   * @param {Node} node
   * @param {any} data
   * @param {any} kind
   */
  function dataToValue(node, data, kind) {
    if (node.kind === "group") {
      return isObject(data)
        ? dataToGroup(node.children, data, kind, true)
        : node.initial;
    }
    if (node.kind === "rows") {
      if (!Array.isArray(data)) return node.initial;
      return data.map((row) => dataToGroup(node.children, row, kind, false));
    }
    if (node.kind === "boolean") return data ?? node.initial;
    return startOf(node, data);
  }

  /**
   * @param {Node[]} list
   * @param {any} data
   * @param {any} kind
   * @param {boolean} mark Remember that the group was there.
   * @returns {Record<string | symbol, any>}
   */
  function dataToGroup(list, data, kind, mark) {
    /** @type {Record<string | symbol, any>} */
    const values = {};
    const known = new Set();
    for (const node of list) {
      if (isActive(node, kind)) known.add(node.property);
      if (node.kind === "const") continue;
      values[node.key] = isActive(node, kind)
        ? dataToValue(node, own(data, node.property), kind)
        : node.initial;
    }
    const rest = Object.entries(data ?? {}).filter(([key]) => !known.has(key));
    if (mark || rest.length > 0) {
      values[EXTRA] = { kind, data: Object.fromEntries(rest) };
    }
    return values;
  }

  /**
   * @param {Node[]} list
   * @param {string} name
   * @param {any} kind
   * @returns {string | undefined}
   */
  function findPath(list, name, kind) {
    for (const node of list) {
      const { property } = node;
      if (node.kind === "const" || !isActive(node, kind)) continue;
      if (name === property) return node.key;
      if (!name.startsWith(`${property}.`)) continue;
      const rest = name.slice(property.length + 1);
      const found =
        node.kind === "rows"
          ? findInRow(node, rest, kind)
          : findPath(node.children, rest, kind);
      if (found !== undefined) return `${node.key}.${found}`;
    }
    return undefined;
  }

  /**
   * @param {Node} node
   * @param {string} name
   * @param {any} kind
   */
  function findInRow(node, name, kind) {
    const [index, ...rest] = name.split(".");
    if (!INDEX.test(index) && index !== "*") return undefined;
    if (rest.length === 0) return index;
    const found = findPath(node.children, rest.join("."), kind);
    return found === undefined ? undefined : `${index}.${found}`;
  }

  /**
   * `a.b` beside an `a` that holds a `b`: nothing tells their names apart.
   * @param {Node[]} list
   * @param {Map<string, Node[]>} [seen]
   */
  function reportTwins(list, seen = new Map()) {
    for (const node of list) {
      const others = seen.get(node.name) ?? [];
      const twin = others.some(
        ({ kinds }) =>
          !kinds || !node.kinds || kinds.some((kind) => isActive(node, kind)),
      );
      if (twin) report(node.name, "properties", node.listed);
      seen.set(node.name, [...others, node]);
      reportTwins(node.children, seen);
    }
  }

  /** @type {Node[]} */
  let nodes = [];
  /** @type {Schema} */
  let root = {};
  try {
    const flat = flatten(schema, ["#"]);
    root = flat.schema;
    nodes = buildRoot(root, flat.trail);
  } catch (error) {
    if (!(error instanceof Unreadable)) throw error;
    report("", error.message, true);
  }
  reportTwins(nodes);
  const initialValues = settle(nodes, "", undefined, []);

  return {
    fields: {
      title: root.title ?? "",
      description: root.description ?? "",
      nodes,
      rows: rows.map((row) => ("names" in row ? row : { names: row })),
    },
    options: { initialValues, required, rules, when },
    labels,
    unsupported,
    toData: (values) => groupToData(nodes, values, kindIn(values)),
    toValues(data) {
      if (!isObject(data)) return initialValues;
      const kind = tag
        ? startOf(tag, own(data, tag.property)) || tag.initial
        : undefined;
      return dataToGroup(nodes, data, kind, false);
    },
    toErrors: (errors, values = initialValues) =>
      Object.fromEntries(
        Object.entries(errors).map(([name, message]) => [
          findPath(nodes, name, kindIn(values)) ?? name,
          message,
        ]),
      ),
    pathOf: (name, values = initialValues) =>
      findPath(nodes, name, kindIn(values)),
  };
}
