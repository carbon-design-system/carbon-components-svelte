// @vitest-environment node
import {
  type JsonNode,
  jsonToNodes,
  nodeToJson,
} from "carbon-components-svelte/utils/json-to-nodes";

const all = (nodes: ReadonlyArray<JsonNode>): JsonNode[] =>
  nodes.flatMap((node) => [node, ...all(node.nodes ?? [])]);
const marks = (nodes: ReadonlyArray<JsonNode>) =>
  Object.fromEntries(
    all(nodes)
      .filter((node) => node.changed)
      .map((node) => [node.id, node.changed]),
  );

const PAYLOAD = `{
  "id": 9007199254740993,
  "late": true,
  "agent": null,
  "shipment": { "to": "Oslo", "stops": ["Hamburg", "Gdansk"], "extra": {} }
}`;

describe("jsonToNodes", () => {
  it("names each node by its path", () => {
    expect(
      all(jsonToNodes(PAYLOAD)).map(({ id, text, kind }) => [id, text, kind]),
    ).toEqual([
      ["$.id", "id: 9007199254740993", "number"],
      ["$.late", "late: true", "boolean"],
      ["$.agent", "agent: null", "null"],
      ["$.shipment", "shipment", "object"],
      ["$.shipment.to", 'to: "Oslo"', "string"],
      ["$.shipment.stops", "stops", "list"],
      ["$.shipment.stops[0]", '0: "Hamburg"', "string"],
      ["$.shipment.stops[1]", '1: "Gdansk"', "string"],
      ["$.shipment.extra", "extra: {}", "object"],
    ]);
  });

  it("quotes a name that isn't a word in the path", () => {
    expect(
      jsonToNodes({ "content-type": 1, 'a"b': 2, "": 3 }).map(({ id }) => id),
    ).toEqual(['$["content-type"]', '$["a\\"b"]', '$[""]']);
  });

  it.each(["1.50", "1E5", "-0", "12345678901234567890.123", "1e400"])(
    "keeps the number %s as it is written",
    (number) => {
      expect(jsonToNodes(`[${number}]`)[0]).toMatchObject({
        value: number,
        kind: "number",
      });
    },
  );

  it("doesn't take text for a number", () => {
    const nodes = jsonToNodes(
      String.raw`["#1.50", "\u00231.50", "a \"1.50", 1.50]`,
    );
    expect(nodes.map(({ kind }) => kind)).toEqual([
      "string",
      "string",
      "string",
      "number",
    ]);
    expect(nodes[1].value).toBe('"#1.50"');
  });

  it("reads a value as JSON writes it", () => {
    const at = new Date(Date.UTC(2026, 11, 31));
    expect(
      jsonToNodes({ at, skipped: undefined }).map(({ text }) => text),
    ).toEqual(['at: "2026-12-31T00:00:00.000Z"']);
    expect(jsonToNodes(undefined)).toEqual([]);
  });

  it("throws for text that isn't JSON", () => {
    expect(() => jsonToNodes("{ late: true }")).toThrow(SyntaxError);
  });

  it("shows one node for a value on its own", () => {
    expect(jsonToNodes("1.50")).toEqual([
      {
        id: "$",
        text: "$: 1.50",
        key: "$",
        value: "1.50",
        kind: "number",
        path: "$",
      },
    ]);
  });

  it("splits a long list into ranges", () => {
    const list = Array.from({ length: 250 }, (_, i) => i);
    const ranges = jsonToNodes({ list })[0].nodes ?? [];

    expect(
      ranges.map(({ id, text, nodes }) => [id, text, nodes?.length]),
    ).toEqual([
      ["$.list[0:100]", "0 to 99", 100],
      ["$.list[100:200]", "100 to 199", 100],
      ["$.list[200:250]", "200 to 249", 50],
    ]);
    expect(ranges[1].nodes?.[0].id).toBe("$.list[100]");
    expect(jsonToNodes({ list }, { rangeSize: 0 })[0].nodes).toHaveLength(250);
    expect(jsonToNodes({ list: list.slice(0, 100) })[0].nodes).toHaveLength(
      100,
    );
  });

  it.each([
    ["a value", "a"],
    ["an object", { b: 1 }],
  ])("doesn't take showing or hiding %s for a change", (_, k) => {
    const isSecret = (_path: string, key: string) => key === "k";
    const hidden = jsonToNodes({ k }, { isSecret });
    const shown = jsonToNodes({ k });
    const marks = [
      ...jsonToNodes({ k }, { previous: hidden }),
      ...jsonToNodes({ k }, { previous: shown, isSecret }),
    ].flatMap(({ changed, changes }) => [changed, changes]);
    expect(marks).toEqual([undefined, undefined, undefined, undefined]);
  });

  it("names a range of one item by its index", () => {
    const nodes = jsonToNodes([1, 2, 3], { rangeSize: 2 });
    expect(nodes.map(({ text }) => text)).toEqual(["0 to 1", "2"]);
  });

  it("leaves nothing of a secret in its node", () => {
    const nodes = jsonToNodes(
      { token: "whsec_4tq8", key: { private: "whsec_9" }, name: "a" },
      { isSecret: (path, key) => path === "$.token" || key === "key" },
    );
    expect(nodes.map(({ kind }) => kind)).toEqual([
      "secret",
      "secret",
      "string",
    ]);
    expect(JSON.stringify(nodes)).not.toContain("whsec");
  });

  describe("changes", () => {
    const before = { a: 1, gone: 1, kept: { x: 1 }, list: [1, 2] };
    const changesOf = (nodes: ReadonlyArray<JsonNode>) =>
      Object.fromEntries(
        all(nodes)
          .filter((node) => node.changes)
          .map((node) => [node.id, node.changes]),
      );

    it("marks what is new or has changed, and counts it in each branch", () => {
      const nodes = jsonToNodes(
        { a: 2, kept: { x: { y: 1 } }, list: [1, 3, { deep: { er: 1 } }] },
        { previous: jsonToNodes(before) },
      );
      expect(marks(nodes)).toEqual({
        "$.a": "changed",
        "$.kept.x": "changed",
        "$.list[1]": "changed",
        "$.list[2]": "new",
      });
      expect(changesOf(nodes)).toEqual({ "$.kept": 1, "$.list": 2 });
    });

    it("marks a branch that lost something, also with as many as before", () => {
      const previous = jsonToNodes(before);
      const lost = jsonToNodes({ ...before, list: [1] }, { previous });
      expect(marks(lost)).toEqual({ "$.list": "changed" });

      const renamed = jsonToNodes({ ...before, kept: { y: 1 } }, { previous });
      expect(marks(renamed)).toEqual({
        "$.kept": "changed",
        "$.kept.y": "new",
      });
    });

    it("marks nothing in the same data, nor in the first", () => {
      const previous = jsonToNodes(before);
      expect(marks(jsonToNodes(before, { previous }))).toEqual({});
      expect(marks(jsonToNodes(before, { previous: [] }))).toEqual({});
    });

    it("knows an item again when its list becomes long", () => {
      const list = Array.from({ length: 100 }, (_, i) => i);
      const previous = jsonToNodes({ list });
      const nodes = jsonToNodes({ list: [...list, 100] }, { previous });
      expect(marks(nodes)).toEqual({ "$.list[100]": "new" });
      expect(changesOf(nodes)).toEqual({ "$.list": 1, "$.list[100:101]": 1 });
    });
  });
});

describe("nodeToJson", () => {
  it("writes a branch as JSON, with its numbers and without its ranges", () => {
    const value = {
      empty: [],
      none: {},
      "a b": 'q"\n',
      list: Array.from({ length: 150 }, (_, i) => ({ i })),
    };
    const [node] = jsonToNodes({ value });
    expect(nodeToJson(node)).toBe(JSON.stringify(value, null, 2));
    expect(nodeToJson(node, 0)).toBe(JSON.stringify(value));
    expect(nodeToJson(jsonToNodes('{"a":[1.50]}')[0], 0)).toBe("[1.50]");
  });

  it("writes all of it", () => {
    const text = '{"id":9007199254740993,"none":[]}';
    const nodes = jsonToNodes(text);
    expect(nodeToJson({ kind: "object", nodes }, 0)).toBe(text);
    expect(nodeToJson({ kind: "list", nodes: jsonToNodes("[]") })).toBe("[]");
  });

  it("writes a range as a list", () => {
    const [node] = jsonToNodes([1, 2, 3], { rangeSize: 2 });
    expect(nodeToJson(node, 0)).toBe("[1,2]");
  });

  it("keeps a secret hidden", () => {
    const [node] = jsonToNodes(
      { user: { token: "whsec_4tq8" } },
      { isSecret: (_, key) => key === "token" },
    );
    expect(nodeToJson(node, 0)).toBe('{"token":"••••••••"}');
  });
});
