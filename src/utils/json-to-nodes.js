// @ts-check
/**
 * @typedef {import("./json-to-nodes.d.ts").JsonNode} JsonNode
 * @typedef {import("./json-to-nodes.d.ts").JsonToNodesOptions} JsonToNodesOptions
 */

const SHORT_NAME = /^[A-Za-z_]\w*$/;
const QUOTE_OR_NUMBER = /"|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g;
const ESCAPE_OR_QUOTE = /\\.|"/g;
const ESCAPED_MARK = /\\u0023/g;
const HIDDEN = "••••••••";

/** @type {NonNullable<JsonToNodesOptions["countText"]>} */
const defaultCountText = (count, kind) => {
  const word = kind === "list" ? "item" : "key";
  return `${count} ${count === 1 ? word : `${word}s`}`;
};

/** @type {NonNullable<JsonToNodesOptions["rangeText"]>} */
const defaultRangeText = (first, last) =>
  first === last ? `${first}` : `${first} to ${last}`;

/**
 * `JSON.parse` turns 9007199254740993 into 9007199254740992 and 1.50 into
 * 1.5, so numbers it would write in another way go through it as strings.
 * @param {string} text
 */
function parse(text) {
  const value = JSON.parse(text);
  const plain = text.replace(ESCAPED_MARK, "#");
  let mark = "#";
  while (plain.includes(mark)) mark += "#";
  let next = "";
  let done = 0;
  QUOTE_OR_NUMBER.lastIndex = 0;
  for (
    let match = QUOTE_OR_NUMBER.exec(text);
    match;
    match = QUOTE_OR_NUMBER.exec(text)
  ) {
    const [token] = match;
    if (token === '"') {
      // Not one pattern for the whole string: with very many escapes, that
      // overflows the stack in Chrome.
      ESCAPE_OR_QUOTE.lastIndex = QUOTE_OR_NUMBER.lastIndex;
      while (ESCAPE_OR_QUOTE.exec(text)?.[0] !== '"');
      QUOTE_OR_NUMBER.lastIndex = ESCAPE_OR_QUOTE.lastIndex;
    } else if (String(Number(token)) !== token) {
      next += `${text.slice(done, match.index)}"${mark}${token}"`;
      done = QUOTE_OR_NUMBER.lastIndex;
    }
  }
  return { value: done ? JSON.parse(next + text.slice(done)) : value, mark };
}

/**
 * The children of a branch, without the ranges of a long list.
 * @param {ReadonlyArray<JsonNode>} nodes
 */
function withoutRanges(nodes) {
  return nodes[0]?.kind === "range"
    ? nodes.flatMap((node) => node.nodes ?? [])
    : nodes;
}

/**
 * What is new counts once, whatever is in it.
 * @param {ReadonlyArray<JsonNode>} nodes
 */
function countChanges(nodes) {
  let count = 0;
  for (const { changed, changes = 0 } of nodes) count += changed ? 1 : changes;
  return count;
}

/**
 * Turn JSON into nodes for a `TreeView`.
 * @param {unknown} input
 * @param {JsonToNodesOptions} [options]
 * @returns {JsonNode[]}
 */
export function jsonToNodes(input, options = {}) {
  const {
    isSecret,
    previous,
    rangeSize = 100,
    countText = defaultCountText,
    rangeText = defaultRangeText,
  } = options;
  const text = typeof input === "string" ? input : JSON.stringify(input);
  if (text === undefined) return [];
  const { value: root, mark } = parse(text);

  /**
   * @param {string} key
   * @param {any} value
   * @param {string} path
   * @param {JsonNode | null | undefined} last
   * @returns {JsonNode}
   */
  function toNode(key, value, path, last) {
    const secret = isSecret?.(path, key);
    // Dots say nothing about the value, so there is nothing to compare.
    const before =
      last && (secret || last.kind === "secret") ? undefined : last;
    /** @type {JsonNode} */
    let node;
    if (secret) {
      node = leaf(key, path, "secret", HIDDEN);
    } else if (value === null) {
      node = leaf(key, path, "null", "null");
    } else if (typeof value === "object") {
      return branch(key, value, path, before);
    } else if (typeof value === "string" && value.startsWith(mark)) {
      node = leaf(key, path, "number", value.slice(mark.length));
    } else {
      const kind = /** @type {JsonNode["kind"]} */ (typeof value);
      node = leaf(key, path, kind, JSON.stringify(value));
    }
    if (before === null) node.changed = "new";
    else if (
      before &&
      (before.kind !== node.kind || before.value !== node.value)
    ) {
      node.changed = "changed";
    }
    return node;
  }

  /**
   * @param {string} key
   * @param {string} path
   * @param {JsonNode["kind"]} kind
   * @param {string} value
   * @returns {JsonNode}
   */
  function leaf(key, path, kind, value) {
    return { id: path, text: `${key}: ${value}`, key, value, kind, path };
  }

  /**
   * @param {string} key
   * @param {Record<string, unknown> | unknown[]} value
   * @param {string} path
   * @param {JsonNode | null | undefined} before
   * @returns {JsonNode}
   */
  function branch(key, value, path, before) {
    const kind = Array.isArray(value) ? "list" : "object";
    const wasBranch = before?.kind === kind;
    const earlier = wasBranch ? withoutRanges(before.nodes ?? []) : undefined;
    const nodes = children(value, path, earlier);
    const node = leaf(key, path, kind, kind === "list" ? "[]" : "{}");
    if (nodes.length > 0) {
      node.text = key;
      node.value = countText(nodes.length, kind);
      node.nodes = kind === "list" ? toRanges(nodes, path) : nodes;
      const changes = countChanges(nodes);
      if (changes > 0) node.changes = changes;
    }
    const ids = earlier && new Set(nodes.map(({ id }) => id));
    if (before === null) node.changed = "new";
    else if (before && (!wasBranch || earlier?.some(({ id }) => !ids?.has(id))))
      node.changed = "changed";
    return node;
  }

  /**
   * @param {Record<string, unknown> | unknown[]} value
   * @param {string} path
   * @param {ReadonlyArray<JsonNode> | undefined} earlier
   */
  function children(value, path, earlier) {
    const byId = earlier && new Map(earlier.map((node) => [node.id, node]));
    /** @param {string} id */
    const find = (id) => byId && (byId.get(id) ?? null);
    if (Array.isArray(value)) {
      return value.map((item, index) => {
        const id = `${path}[${index}]`;
        return toNode(String(index), item, id, find(id));
      });
    }
    return Object.keys(value).map((name) => {
      const id = SHORT_NAME.test(name)
        ? `${path}.${name}`
        : `${path}[${JSON.stringify(name)}]`;
      return toNode(name, value[name], id, find(id));
    });
  }

  /**
   * @param {JsonNode[]} nodes
   * @param {string} path
   */
  function toRanges(nodes, path) {
    if (!(rangeSize > 0) || nodes.length <= rangeSize) return nodes;
    /** @type {JsonNode[]} */
    const ranges = [];
    for (let start = 0; start < nodes.length; start += rangeSize) {
      const items = nodes.slice(start, start + rangeSize);
      const end = start + items.length;
      const key = rangeText(start, end - 1);
      /** @type {JsonNode} */
      const range = {
        id: `${path}[${start}:${end}]`,
        text: key,
        key,
        value: "",
        kind: "range",
        path: `${path}[${start}:${end}]`,
        nodes: items,
      };
      const changes = countChanges(items);
      if (changes > 0) range.changes = changes;
      ranges.push(range);
    }
    return ranges;
  }

  // A page starts with no nodes at all, and then nothing is new.
  const earlier = previous?.length ? withoutRanges(previous) : undefined;
  if (root === null || typeof root !== "object") {
    return [toNode("$", root, "$", earlier?.[0])];
  }
  const nodes = children(root, "$", earlier);
  return Array.isArray(root) ? toRanges(nodes, "$") : nodes;
}

/**
 * Write a node of `jsonToNodes` as JSON again, with its numbers as they were.
 * @param {JsonNode | { kind: "object" | "list"; nodes: ReadonlyArray<JsonNode> }} node
 * @param {number} [indent]
 * @returns {string}
 */
export function nodeToJson(node, indent = 2) {
  /**
   * @param {JsonNode | { kind: "object" | "list"; nodes: ReadonlyArray<JsonNode> }} from
   * @param {string} margin
   * @returns {string}
   */
  function write(from, margin) {
    if (from.kind === "secret") return JSON.stringify(from.value);
    if ("value" in from && !from.nodes) return from.value;
    const isObject = from.kind === "object";
    const [open, close] = isObject ? "{}" : "[]";
    if (!from.nodes?.length) return open + close;
    const inner = margin + " ".repeat(indent);
    const lines = withoutRanges(from.nodes).map((child) => {
      const name = isObject
        ? `${JSON.stringify(child.key)}:${indent > 0 ? " " : ""}`
        : "";
      return name + write(child, inner);
    });
    return indent > 0
      ? `${open}\n${inner}${lines.join(`,\n${inner}`)}\n${margin}${close}`
      : `${open}${lines.join(",")}${close}`;
  }
  return write(node, "");
}
