// @vitest-environment node
import {
  checkCidr,
  cidrContains,
  cidrOverlaps,
  formatAddress,
  formatCidr,
  isolateLtr,
  parseCidr,
} from "../../src/utils/cidr.js";

const block = (text: string) => {
  const parsed = parseCidr(text);
  assert(parsed, text);
  return parsed;
};

describe("parseCidr", () => {
  it.each([
    ["10.240.0.0/24", 4, 24, "10.240.0.0", "10.240.0.255", 256n],
    ["0.0.0.0/0", 4, 0, "0.0.0.0", "255.255.255.255", 4_294_967_296n],
    ["192.0.2.7/32", 4, 32, "192.0.2.7", "192.0.2.7", 1n],
    ["192.0.2.6/31", 4, 31, "192.0.2.6", "192.0.2.7", 2n],
    ["  172.16.0.0/12\n", 4, 12, "172.16.0.0", "172.31.255.255", 1_048_576n],
    [
      "2001:db8::/32",
      6,
      32,
      "2001:db8::",
      "2001:db8:ffff:ffff:ffff:ffff:ffff:ffff",
      2n ** 96n,
    ],
    ["::/0", 6, 0, "::", "ffff:ffff:ffff:ffff:ffff:ffff:ffff:ffff", 2n ** 128n],
    ["::1/128", 6, 128, "::1", "::1", 1n],
  ] as const)("reads %j", (text, version, prefix, first, last, size) => {
    const parsed = block(text);
    expect(parsed.version).toBe(version);
    expect(parsed.prefix).toBe(prefix);
    expect(formatAddress(version, parsed.network)).toBe(first);
    expect(formatAddress(version, parsed.last)).toBe(last);
    expect(parsed.size).toBe(size);
    expect(parsed.hostBits).toBe(false);
  });

  it.each([
    ["10.240.0.5/24", "10.240.0.0/24"],
    ["10.0.0.1/0", "0.0.0.0/0"],
    ["2001:db8::1/64", "2001:db8::/64"],
  ])("clears the host bits of %s to %s", (text, network) => {
    const parsed = block(text);
    expect(parsed.hostBits).toBe(true);
    expect(formatCidr(parsed)).toBe(network);
  });

  it.each([
    ["", "empty"],
    ["10.0.0.0", "a bare address"],
    ["10.0.0.0/", "no prefix"],
    ["10.0.0.0/33", "a prefix past 32"],
    ["10.0.0.0/-1", "a signed prefix"],
    ["10.0.0.0/08", "a prefix with a leading zero"],
    ["010.0.0.0/8", "an octet with a leading zero"],
    ["10.0.0.256/24", "an octet above 255"],
    ["10.0.0/24", "three octets"],
    ["10.0.0.0.0/24", "five octets"],
    ["10.0..0/24", "an empty octet"],
    ["10.0.0.0 /24", "a space inside"],
    ["10.0.0.0/24/8", "two prefixes"],
    ["١٠.0.0.0/8", "non-ASCII digits"],
    ["0x0a.0.0.0/8", "a hex octet"],
    ["2001:db8::/129", "a prefix past 128"],
    ["2001:db8:::/32", "three colons"],
    ["2001::db8::/32", "two compressions"],
    ["1:2:3:4:5:6:7:8:9/64", "nine groups"],
    ["1:2:3:4:5:6:7/64", "seven groups without a compression"],
    ["1:2:3:4:5:6:7:8::/64", "a compression with eight groups"],
    ["2001:db8::12345/64", "a five-digit group"],
    ["2001:db8::g/64", "a non-hex group"],
    [":1::/64", "a leading single colon"],
    ["fe80::1%eth0/64", "a zone id"],
    ["1.2.3.4::/96", "an IPv4 head"],
    ["::ffff:1.2.3/96", "a short IPv4 tail"],
  ])("refuses %j (%s)", (text) => {
    expect(parseCidr(text)).toBeNull();
  });

  it("expands every form of IPv6 compression to the same address", () => {
    const forms = [
      "2001:0db8:0000:0000:0000:0000:0000:0001/128",
      "2001:db8:0:0:0:0:0:1/128",
      "2001:db8::1/128",
      "2001:DB8::0:1/128",
    ];
    const addresses = new Set(forms.map((text) => block(text).address));
    expect(addresses.size).toBe(1);
    expect(formatCidr(block(forms[0]))).toBe("2001:db8::1/128");
  });

  it.each([
    ["1::/16", "1::"],
    ["1:2:3:4:5:6:7::/128", "1:2:3:4:5:6:7:0"],
    ["::2:3:4:5:6:7:8/128", "0:2:3:4:5:6:7:8"],
    ["::ffff:192.0.2.1/128", "::ffff:192.0.2.1"],
    ["64:ff9b::192.0.2.1/128", "64:ff9b::c000:201"],
  ])("reads %s as %s", (text, address) => {
    expect(formatAddress(6, block(text).address)).toBe(address);
  });

  it("accepts only the family asked for", () => {
    expect(parseCidr("10.0.0.0/8", "ipv6")).toBeNull();
    expect(parseCidr("2001:db8::/32", "ipv4")).toBeNull();
    expect(parseCidr("10.0.0.0/8", "ipv4")).not.toBeNull();
    expect(parseCidr("2001:db8::/32", "ipv6")).not.toBeNull();
  });
});

describe("formatAddress", () => {
  it.each([
    // RFC 5952: the longest zero run, the first on a tie, never one group.
    ["2001:db8:0:0:1:0:0:1", "2001:db8::1:0:0:1"],
    ["2001:0:0:1:0:0:0:1", "2001:0:0:1::1"],
    ["2001:db8:0:1:1:1:1:1", "2001:db8:0:1:1:1:1:1"],
    ["0:0:0:0:0:0:0:0", "::"],
    ["fe80:0:0:0:0:0:0:0", "fe80::"],
  ])("writes %s as %s", (expanded, canonical) => {
    expect(formatAddress(6, block(`${expanded}/128`).address)).toBe(canonical);
  });
});

describe("cidrContains and cidrOverlaps", () => {
  it.each([
    ["10.0.0.0/16", "10.0.1.0/24", true, true],
    ["10.0.0.0/16", "10.0.0.0/16", true, true],
    ["10.0.1.0/24", "10.0.0.0/16", false, true],
    ["10.0.0.0/24", "10.0.1.0/24", false, false],
    // Adjacent blocks share no address.
    ["10.0.0.0/25", "10.0.0.128/25", false, false],
    ["0.0.0.0/0", "192.0.2.7/32", true, true],
    ["2001:db8::/32", "2001:db8:1::/48", true, true],
    // Different versions never meet, even where the numbers would.
    ["0.0.0.0/0", "::/0", false, false],
  ])("%s and %s: contains %s, overlaps %s", (a, b, contains, overlaps) => {
    expect(cidrContains(block(a), block(b))).toBe(contains);
    expect(cidrOverlaps(block(a), block(b))).toBe(overlaps);
    expect(cidrOverlaps(block(b), block(a))).toBe(overlaps);
  });
});

describe("checkCidr", () => {
  const within = block("10.0.0.0/16");
  const avoid = [null, block("10.0.0.0/24"), block("10.0.4.0/22")];

  it.each([
    ["", null],
    ["   ", null],
    ["10.0.300.0/24", { code: "format" }],
    ["10.0.1.9/24", { code: "host-bits", suggestion: "10.0.1.0/24" }],
    ["10.1.0.0/24", { code: "outside", within: "10.0.0.0/16" }],
    ["10.0.0.0/8", { code: "outside", within: "10.0.0.0/16" }],
    ["10.0.0.128/25", { code: "overlap", index: 1 }],
    ["10.0.0.0/20", { code: "overlap", index: 1 }],
    ["10.0.6.0/24", { code: "overlap", index: 2 }],
    ["10.0.1.0/24", null],
  ])("finds %j: %j", (text, issue) => {
    expect(checkCidr(text, { family: "ipv4", within, avoid }).issue).toEqual(
      issue,
    );
  });

  it("puts a format problem before the host bits, and the host bits before the rules", () => {
    // `/33` could be read as host bits on a valid block; it is not a block.
    expect(checkCidr("10.0.0.1/33").issue).toEqual({ code: "format" });
    expect(checkCidr("10.1.0.1/24", { within }).issue?.code).toBe("host-bits");
  });

  it("returns the block for a rule it breaks, and none for text that isn't one", () => {
    expect(checkCidr("10.1.0.0/24", { within }).block?.prefix).toBe(24);
    expect(checkCidr("10.0.0.1/24").block).toBeNull();
    expect(checkCidr("nope").block).toBeNull();
  });

  it("refuses the other family", () => {
    expect(checkCidr("2001:db8::/32", { family: "ipv4" }).issue).toEqual({
      code: "format",
    });
  });
});

describe("isolateLtr", () => {
  it("wraps text in a left-to-right isolate", () => {
    const text = isolateLtr("10.0.0.0/8");
    expect(text.codePointAt(0)).toBe(0x2066);
    expect(text.codePointAt(text.length - 1)).toBe(0x2069);
    expect(text.slice(1, -1)).toBe("10.0.0.0/8");
  });
});
