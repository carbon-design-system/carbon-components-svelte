/**
 * IPv4 and IPv6 CIDR blocks: parsing, the address range, containment and
 * overlap. Pure functions; no DOM.
 */

export type CidrVersion = 4 | 6;

export type CidrFamily = "ipv4" | "ipv6" | "any";

/**
 * A parsed block. `network` and `last` are the first and last addresses of
 * the range, with the host bits of `address` cleared and set.
 */
export type ParsedCidr = {
  version: CidrVersion;
  /** The address as written. */
  address: bigint;
  prefix: number;
  network: bigint;
  last: bigint;
  /** Number of addresses in the block. */
  size: bigint;
  /** Whether `address` has bits set past the prefix. */
  hostBits: boolean;
};

/**
 * Why a block is not accepted.
 * - `format`: the text is not a block of an accepted version.
 * - `host-bits`: the address has bits set past the prefix; `suggestion` is
 *   the block's network, such as `10.240.0.0/24`.
 * - `outside`: not inside `within`, written canonically.
 * - `overlap`: shares addresses with `avoid[index]`.
 */
export type CidrIssue =
  | { code: "format" }
  | { code: "host-bits"; suggestion: string }
  | { code: "outside"; within: string }
  | { code: "overlap"; index: number };

/**
 * Parse `address/prefix`. Surrounding whitespace is ignored; anything else
 * outside the grammar, such as a bare address, a leading zero or an octet
 * above 255, returns `null`.
 */
export function parseCidr(text: string, family?: CidrFamily): ParsedCidr | null;

/**
 * Write an address the canonical way: dotted decimal for IPv4; for IPv6,
 * lower-case groups without leading zeros, the longest run of two or more
 * zero groups as `::` (RFC 5952), and an IPv4-mapped address with a dotted
 * tail.
 */
export function formatAddress(version: CidrVersion, value: bigint): string;

/** The block's network in canonical form, such as `10.240.0.0/24`. */
export function formatCidr(block: ParsedCidr): string;

/**
 * Whether every address of `inner` is in `outer`. Blocks of different
 * versions never contain each other.
 */
export function cidrContains(outer: ParsedCidr, inner: ParsedCidr): boolean;

/** Whether the blocks share at least one address. */
export function cidrOverlaps(a: ParsedCidr, b: ParsedCidr): boolean;

/**
 * Check a typed block against the rules. The first problem wins, in order:
 * the text does not parse, host bits are set, the block is not inside
 * `within`, it overlaps a block in `avoid` (the first, by index).
 *
 * Empty text has no block and no issue. `null` rules are skipped.
 */
export function checkCidr(
  text: string,
  rules?: {
    family?: CidrFamily;
    within?: ParsedCidr | null;
    avoid?: ReadonlyArray<ParsedCidr | null>;
  },
): { block: ParsedCidr | null; issue: CidrIssue | null };

/**
 * Wrap text in a left-to-right isolate, so an address keeps its order inside
 * a sentence of either direction.
 */
export function isolateLtr(text: string): string;
