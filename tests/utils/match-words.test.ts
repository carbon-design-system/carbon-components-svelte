// @vitest-environment node
import { highlightSegments } from "../../src/utils/fuzzy-match.js";
import { matchWords } from "../../src/utils/match-words.js";

type Item = { id: string; text: string; group?: string; mail?: string };

const toItems = (...names: string[]): Item[] =>
  names.map((text) => ({ id: text, text }));

const names = (items: Item[], query: string) =>
  matchWords(items, query).items.map((item) => item.text);

/** The name with what was found in brackets. */
function marked(items: Item[], query: string) {
  const { items: found, indices } = matchWords(items, query);
  return found.map((item) =>
    highlightSegments(item.text, indices?.(item) ?? [])
      .map((segment) => (segment.match ? `[${segment.text}]` : segment.text))
      .join(""),
  );
}

describe("matchWords", () => {
  it("returns every item without a query", () => {
    const items = toItems("web", "db");
    expect(matchWords(items, "  ")).toEqual({ items });
  });

  it("finds words in any order, and all of them", () => {
    const items = toItems("web-prod-01", "db-prod-01", "db-test-01");
    expect(names(items, "prod db")).toEqual(["db-prod-01"]);
  });

  it("ranks by where the word is, and keeps the order of the list for equals", () => {
    const items: Item[] = [
      { id: "1", text: "Payments", group: "Team Database" },
      { id: "2", text: "mongodb" },
      { id: "3", text: "old-db-prod" },
      { id: "4", text: "db-prod-02" },
      { id: "5", text: "db-prod-01" },
      { id: "6", text: "db" },
      { id: "7", text: "web" },
    ];
    expect(names(items, "d")).toEqual([
      "db-prod-02",
      "db-prod-01",
      "db",
      "old-db-prod",
      "mongodb",
      "Payments",
    ]);
    expect(names(items, "db")[0]).toBe("db");
  });

  it("prefers the start of a later word to the inside of an earlier one", () => {
    expect(marked(toItems("mydb db"), "db")).toEqual(["mydb [db]"]);
  });

  it.each([
    ["sao", "São Paulo", "[São] Paulo"],
    ["SÃO", "Sao Paulo", "[Sao] Paulo"],
    // Two characters for the accented letter.
    ["ole", "Cafe\u0301 Ole", "Cafe\u0301 [Ole]"],
    ["cafe ole", "Cafe\u0301 Ole", "[Cafe\u0301] [Ole]"],
    // Folding makes the text longer.
    ["platz", "Straße Platz", "Straße [Platz]"],
    ["strasse", "Straße Platz", "[Straße] Platz"],
    ["οδοσ", "ΟΔΟΣ", "[ΟΔΟΣ]"],
    ["istanbul", "İstanbul", "[İstanbul]"],
  ])("finds %s in %s", (query, text, expected) => {
    expect(marked(toItems(text), query)).toEqual([expected]);
  });

  it.each([
    ["a missing letter", "franfurt"],
    ["two letters that changed places", "frnakfurt"],
    ["two mistakes in a long word", "frenkfort"],
    ["a mistake in the start of the name", "frakn"],
  ])("offers a similar name for %s", (_, query) => {
    const found = matchWords(toItems("Dallas", "Frankfurt"), query);
    expect(found.items.map((item) => item.text)).toEqual(["Frankfurt"]);
    expect(found.similar).toBe(true);
  });

  it("offers similar names only when nothing fits", () => {
    const found = matchWords(toItems("prod", "prob"), "prod");
    expect(found.items.map((item) => item.text)).toEqual(["prod"]);
    expect(found.similar).toBeFalsy();
  });

  it.each([
    ["a short word", "wbe", "web"],
    ["two mistakes in a word under 8 letters", "bilnig", "billing"],
    ["a word that is not there", "billing mainframe", "billing"],
  ])("offers nothing similar for %s", (_, query, text) => {
    expect(matchWords(toItems(text), query)).toMatchObject({
      items: [],
      similar: false,
    });
  });

  it("offers at most five similar names, the closest first", () => {
    const items = toItems(
      "frankfort-1",
      "frankfort-2",
      "frankfort-3",
      "frankfort-4",
      "frankfort-5",
      "frankfurt",
    );
    const found = names(items, "frankfurtt");
    expect(found).toHaveLength(5);
    expect(found[0]).toBe("frankfurt");
  });

  it("reads the name and more text as asked", () => {
    const items: Item[] = [
      { id: "1", text: "A", mail: "nina@example.com" },
      { id: "nina", text: "B" },
    ];
    const found = matchWords(items, "nina", {
      itemToString: (item) => item.id,
      moreText: (item) => item.mail,
    });
    expect(found.items.map((item) => item.text)).toEqual(["B", "A"]);
  });

  it("follows a name that changes in place", () => {
    const items = toItems("web");
    names(items, "web");
    items[0].text = "db";
    expect(names(items, "web")).toEqual([]);
    expect(names(items, "db")).toEqual(["db"]);
  });
});
