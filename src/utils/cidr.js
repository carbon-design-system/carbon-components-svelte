// @ts-check
// IPv4 and IPv6 CIDR blocks: parsing, the address range, containment and
// overlap. Pure functions; no DOM. Addresses are BigInts so one code path
// covers both families, IPv6's 128 bits included.

/**
 * @typedef {4 | 6} CidrVersion
 * @typedef {"ipv4" | "ipv6" | "any"} CidrFamily
 */

/**
 * A parsed block. `network` and `last` are the first and last addresses of
 * the range, with the host bits of `address` cleared and set.
 * @typedef {object} ParsedCidr
 * @property {CidrVersion} version
 * @property {bigint} address The address as written.
 * @property {number} prefix
 * @property {bigint} network
 * @property {bigint} last
 * @property {bigint} size Number of addresses in the block.
 * @property {boolean} hostBits Whether `address` has bits set past the prefix.
 */

/**
 * Why a block is not accepted.
 * @typedef {{ code: "format" }
 *   | { code: "host-bits"; suggestion: string }
 *   | { code: "outside"; within: string }
 *   | { code: "overlap"; index: number }} CidrIssue
 */

// Left-to-right isolate and pop directional isolate, built from their code
// points so no formatter writes them into the source as invisible text.
const LRI = String.fromCodePoint(0x2066);
const PDI = String.fromCodePoint(0x2069);

const RE_DECIMAL = /^(?:0|[1-9]\d{0,2})$/;
const RE_HEX_GROUP = /^[\da-f]{1,4}$/i;

/** @param {CidrVersion} version */
function bitsOf(version) {
  return version === 4 ? 32 : 128;
}

/**
 * A decimal with no sign, spaces or leading zeros, at most `max`. Leading
 * zeros are refused: some parsers read `010` as octal 8.
 * @param {string} text
 * @param {number} max
 * @returns {number | null}
 */
function parseDecimal(text, max) {
  if (!RE_DECIMAL.test(text)) return null;
  const value = Number(text);
  return value <= max ? value : null;
}

/**
 * @param {string} text
 * @returns {bigint | null}
 */
function parseIpv4(text) {
  const parts = text.split(".");
  if (parts.length !== 4) return null;
  let value = 0n;
  for (const part of parts) {
    const octet = parseDecimal(part, 255);
    if (octet === null) return null;
    value = (value << 8n) | BigInt(octet);
  }
  return value;
}

/**
 * Hex groups separated by `:`, with at most one `::` for a run of zero
 * groups and an optional dotted IPv4 tail (`::ffff:192.0.2.1`). Zone ids
 * (`%eth0`) are refused: a block has none.
 * @param {string} text
 * @returns {bigint | null}
 */
function parseIpv6(text) {
  const halves = text.split("::");
  if (halves.length > 2) return null;
  /** @type {string[][]} */
  const sides = halves.map((half) => (half === "" ? [] : half.split(":")));
  /** @type {bigint[][]} */
  const groups = [[], []];
  for (let side = 0; side < sides.length; side++) {
    const parts = sides[side];
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      const isTail = side === sides.length - 1 && i === parts.length - 1;
      if (isTail && part.includes(".")) {
        const v4 = parseIpv4(part);
        if (v4 === null) return null;
        groups[side].push(v4 >> 16n, v4 & 0xffffn);
      } else if (RE_HEX_GROUP.test(part)) {
        groups[side].push(BigInt(`0x${part}`));
      } else {
        return null;
      }
    }
  }
  const count = groups[0].length + groups[1].length;
  if (halves.length === 1 ? count !== 8 : count > 7) return null;
  const zeros = 8 - count;
  let value = 0n;
  for (const group of [
    ...groups[0],
    ...Array.from({ length: zeros }, () => 0n),
    ...groups[1],
  ]) {
    value = (value << 16n) | group;
  }
  return value;
}

/**
 * Parse `address/prefix`. Surrounding whitespace is ignored; anything else
 * outside the grammar, such as a bare address, a leading zero or an octet
 * above 255, returns `null`.
 * @param {string} text
 * @param {CidrFamily} [family] Which versions to accept. Defaults to `"any"`.
 * @returns {ParsedCidr | null}
 */
export function parseCidr(text, family = "any") {
  if (typeof text !== "string") return null;
  const trimmed = text.trim();
  const slash = trimmed.indexOf("/");
  if (slash < 0) return null;
  const head = trimmed.slice(0, slash);
  /** @type {CidrVersion} */
  const version = head.includes(":") ? 6 : 4;
  if (family === "ipv4" && version !== 4) return null;
  if (family === "ipv6" && version !== 6) return null;
  const address = version === 4 ? parseIpv4(head) : parseIpv6(head);
  if (address === null) return null;
  const bits = bitsOf(version);
  const prefix = parseDecimal(trimmed.slice(slash + 1), bits);
  if (prefix === null) return null;
  const hostBitCount = BigInt(bits - prefix);
  const hostMask = (1n << hostBitCount) - 1n;
  const network = address & ~hostMask;
  return {
    version,
    address,
    prefix,
    network,
    last: network | hostMask,
    size: 1n << hostBitCount,
    hostBits: (address & hostMask) !== 0n,
  };
}

/**
 * Write an address the canonical way: dotted decimal for IPv4; for IPv6,
 * lower-case groups without leading zeros, the longest run of two or more
 * zero groups as `::` (RFC 5952), and an IPv4-mapped address with a dotted
 * tail.
 * @param {CidrVersion} version
 * @param {bigint} value
 * @returns {string}
 */
export function formatAddress(version, value) {
  if (version === 4) {
    return [24n, 16n, 8n, 0n]
      .map((shift) => String((value >> shift) & 0xffn))
      .join(".");
  }
  if (value >> 32n === 0xffffn) {
    return `::ffff:${formatAddress(4, value & 0xffffffffn)}`;
  }
  /** @type {number[]} */
  const groups = [];
  for (let shift = 112n; shift >= 0n; shift -= 16n) {
    groups.push(Number((value >> shift) & 0xffffn));
  }
  let bestStart = -1;
  let bestLength = 1;
  for (let i = 0; i < 8;) {
    if (groups[i] !== 0) {
      i++;
      continue;
    }
    let end = i;
    while (end < 8 && groups[end] === 0) end++;
    if (end - i > bestLength) {
      bestStart = i;
      bestLength = end - i;
    }
    i = end;
  }
  const hex = groups.map((group) => group.toString(16));
  if (bestStart < 0) return hex.join(":");
  const head = hex.slice(0, bestStart).join(":");
  const tail = hex.slice(bestStart + bestLength).join(":");
  return `${head}::${tail}`;
}

/**
 * The block's network in canonical form, such as `10.240.0.0/24`.
 * @param {ParsedCidr} block
 * @returns {string}
 */
export function formatCidr(block) {
  return `${formatAddress(block.version, block.network)}/${block.prefix}`;
}

/**
 * Whether every address of `inner` is in `outer`. Blocks of different
 * versions never contain each other.
 * @param {ParsedCidr} outer
 * @param {ParsedCidr} inner
 * @returns {boolean}
 */
export function cidrContains(outer, inner) {
  return (
    outer.version === inner.version &&
    outer.network <= inner.network &&
    inner.last <= outer.last
  );
}

/**
 * Whether the blocks share at least one address. Two CIDR blocks either
 * nest or are apart, so this is containment either way.
 * @param {ParsedCidr} a
 * @param {ParsedCidr} b
 * @returns {boolean}
 */
export function cidrOverlaps(a, b) {
  return a.version === b.version && a.network <= b.last && b.network <= a.last;
}

/**
 * Check a typed block against the rules. The first problem wins, in order:
 * the text does not parse, host bits are set (with the network as the
 * suggestion), the block is not inside `within`, it overlaps a block in
 * `avoid` (the first, by index).
 *
 * Empty text has no block and no issue; whether that is acceptable is the
 * caller's `required` rule. `within` and `avoid` entries that are `null`,
 * such as unparseable consumer input, are skipped.
 * @param {string} text
 * @param {{ family?: CidrFamily; within?: ParsedCidr | null; avoid?: ReadonlyArray<ParsedCidr | null> }} [rules]
 * @returns {{ block: ParsedCidr | null; issue: CidrIssue | null }}
 */
export function checkCidr(text, rules = {}) {
  const { family = "any", within = null, avoid = [] } = rules;
  if (typeof text !== "string" || text.trim() === "") {
    return { block: null, issue: null };
  }
  const block = parseCidr(text, family);
  if (!block) return { block: null, issue: { code: "format" } };
  if (block.hostBits) {
    return {
      block: null,
      issue: { code: "host-bits", suggestion: formatCidr(block) },
    };
  }
  if (within && !cidrContains(within, block)) {
    return { block, issue: { code: "outside", within: formatCidr(within) } };
  }
  const index = avoid.findIndex(
    (other) => !!other && cidrOverlaps(other, block),
  );
  if (index >= 0) return { block, issue: { code: "overlap", index } };
  return { block, issue: null };
}

/**
 * Wrap text in a left-to-right isolate, so an address keeps its order inside
 * a sentence of either direction: `2001:db8::/32` would otherwise read
 * `db8::/32:2001` in a right-to-left paragraph.
 * @param {string} text
 * @returns {string}
 */
export function isolateLtr(text) {
  return `${LRI}${text}${PDI}`;
}
