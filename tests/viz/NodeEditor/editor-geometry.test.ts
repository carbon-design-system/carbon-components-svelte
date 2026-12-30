import {
  arrange,
  findPlace,
  goByKey,
} from "carbon-components-svelte/viz/NodeEditor/editor-geometry.js";

describe("editor geometry", () => {
  it("goes through the nodes, and along the links as stops of their own", () => {
    const links = [
      { id: "ab", source: "a", target: "b" },
      { id: "ac", source: "a", target: "c" },
    ];
    const go = (key: string, kind: "node" | "link", id: string) =>
      goByKey(key, ["a", "b", "c"], links, { kind, id })?.id;
    expect(go("ArrowDown", "node", "a")).toBe("b");
    expect(go("ArrowDown", "node", "c")).toBe("c");
    expect(go("ArrowRight", "node", "a")).toBe("ab");
    expect(go("ArrowDown", "link", "ab")).toBe("ac");
    expect(go("ArrowRight", "link", "ac")).toBe("c");
    expect(go("ArrowLeft", "node", "c")).toBe("ac");
    expect(go("ArrowLeft", "link", "ac")).toBe("a");
    expect(go("x", "node", "a")).toBeUndefined();
  });

  it("makes room between the ranks for the names of the links", () => {
    const options = {
      isVertical: false,
      nodeWidth: 100,
      nodeHeight: 40,
      snap: 8,
    };
    const links = [{ source: "a", target: "b" }];
    const at = (nameWidth: number) =>
      arrange(["a", "b"], links, { ...options, nameWidth }).get("b")?.x;
    expect(at(0)).toBe(168);
    expect(at(100)).toBe(240);
  });

  it("finds a free place on the grid", () => {
    const taken = { id: "a", label: "a", ports: [], width: 100, height: 40 };
    expect(
      findPlace(
        { x: 3, y: 2 },
        { width: 100, height: 40 },
        [
          { ...taken, x: 0, y: 0 },
          { ...taken, x: 40, y: 64 },
        ],
        8,
      ),
    ).toEqual({ x: 0, y: 128 });
  });
});
