// @ts-check
import { LINK_WORDS } from "./describe-links.js";
import { sumLinks } from "./sum-links.js";

/** The words for a screen reader, so an app can translate them. */
export const GRAPH_WORDS = {
  ...LINK_WORDS,
  /** @param {number} count @param {string} [locale] */
  links: (count, locale) =>
    `${count.toLocaleString(locale)} ${count === 1 ? "link" : "links"}`,
  /** @param {string} list */
  linked: (list) => `Linked to ${list}`,
  /** @param {number} count @param {string} [locale] */
  more: (count, locale) => `${count.toLocaleString(locale)} more`,
};

/** How many links of a node are listed. */
const MOST = 8;

/**
 * Join the nodes with their links. Rows with the same ends are one link, and
 * without a direction so are those that run the other way. A link to a node
 * that isn't there is left out. Without `value` each link is a 1.
 *
 * @template N
 * @template L
 * @param {ReadonlyArray<N>} rows
 * @param {ReadonlyArray<L>} linkRows
 * @param {import("./graph.d.ts").ReadGraph<N, L>} read
 * @returns {import("./graph.d.ts").Graph<N, L>}
 */
export function joinGraph(rows, linkRows, read) {
  const { id, label, group, source, target, value, directed } = read;
  /** @type {Map<string, import("./graph.d.ts").GraphNode<N, L>>} */
  const nodes = new Map();
  rows.forEach((row, i) => {
    const key = String(id(row, i));
    if (nodes.has(key)) return;
    const own = group?.(row, i);
    nodes.set(key, {
      id: key,
      label: String(label?.(row, i) ?? key),
      group: own === null || own === undefined ? "" : String(own),
      row,
      links: [],
    });
  });

  /** @type {import("./graph.d.ts").GraphLink<N, L>[]} */
  const links = [];
  for (const link of sumLinks(linkRows, {
    source,
    target,
    value: value ?? (() => 1),
  })) {
    const from = nodes.get(link.source);
    const to = nodes.get(link.target);
    if (!from || !to) continue;
    const same = directed
      ? undefined
      : from.links.find(
          (other) => other.source === to && other.target === from,
        );
    if (same) {
      if (value) same.value += link.value;
      same.rows.push(...link.rows);
      continue;
    }
    const joined = {
      source: from,
      target: to,
      value: value ? link.value : 1,
      rows: link.rows,
    };
    links.push(joined);
    from.links.push(joined);
    if (to !== from) to.links.push(joined);
  }
  return { nodes: [...nodes.values()], links };
}

/**
 * How wide the line of each link is, by its value.
 *
 * @param {ReadonlyArray<{ value: number }>} links
 * @param {readonly [number, number]} range In pixels.
 * @returns {number[]}
 */
export function linkWidths(links, [thin, thick]) {
  const values = links.map(({ value }) => value);
  const least = Math.min(...values);
  const span = Math.max(...values) - least;
  return values.map((value) =>
    span > 0 ? thin + ((value - least) / span) * (thick - thin) : thin,
  );
}

/**
 * The links of a node, the largest first, with the node at the other end.
 *
 * @template N
 * @template L
 * @param {import("./graph.d.ts").GraphNode<N, L>} node
 */
function listEnds(node) {
  return node.links
    .map((link) => ({
      isOut: link.source.id === node.id,
      other: link.source.id === node.id ? link.target : link.source,
      value: link.value,
    }))
    .sort((a, b) => b.value - a.value);
}

/**
 * The links of a node as the rows of its tooltip.
 *
 * @template N
 * @template L
 * @param {import("./graph.d.ts").GraphNode<N, L>} node
 * @param {import("./graph.d.ts").EndOptions<N, L>} options
 */
export function endRows(node, { directed, write, words, colorOf, locale }) {
  const ends = listEnds(node);
  const labels = ends.map(({ isOut, other }) =>
    directed ? `${isOut ? "→" : "←"} ${other.label}` : other.label,
  );
  const rows = ends.slice(0, MOST).map(({ other, value }, i) => {
    const label = labels[i];
    const isOnly = labels.indexOf(label) === labels.lastIndexOf(label);
    return {
      label: isOnly ? label : `${label} (${other.id})`,
      value: write(value),
      color: colorOf(other),
    };
  });
  return ends.length > MOST
    ? [...rows, { label: words.more(ends.length - MOST, locale), value: "" }]
    : rows;
}

/**
 * What a screen reader hears at a node.
 *
 * @template N
 * @template L
 * @param {import("./graph.d.ts").GraphNode<N, L>} node
 * @param {{ directed: boolean; isSelected: boolean; write: (value: number) => string; words: import("./graph.d.ts").GraphWords; locale?: string }} options
 */
export function describeNode(
  node,
  { directed, isSelected, write, words, locale },
) {
  const ends = listEnds(node);
  /** @param {typeof ends} list */
  const join = (list) =>
    [
      ...list
        .slice(0, MOST)
        .map(({ other, value }) => `${other.label} ${write(value)}`.trim()),
      ...(list.length > MOST ? [words.more(list.length - MOST, locale)] : []),
    ].join(", ");
  const incoming = join(ends.filter(({ isOut }) => !isOut));
  const outgoing = join(ends.filter(({ isOut }) => isOut));
  const lists = directed
    ? [
        ...(incoming ? [words.from(incoming)] : []),
        ...(outgoing ? [words.to(outgoing)] : []),
      ]
    : ends.length > 0
      ? [words.linked(join(ends))]
      : [];
  const head = [
    node.label,
    ...(node.group ? [node.group] : []),
    words.links(ends.length, locale),
    ...(isSelected ? [words.selected] : []),
  ].join(", ");
  return [head, ...lists].join(". ");
}
