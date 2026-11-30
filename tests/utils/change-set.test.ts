// @vitest-environment node
import { get } from "svelte/store";
import { createChangeSet } from "../../src/utils/change-set.js";

const profile = () => ({
  name: "Ada",
  city: "Austin",
  tags: ["ops"],
});

describe("createChangeSet", () => {
  it("counts a changed key, and drops it when typed back", () => {
    const changes = createChangeSet(profile());
    changes.set("city", "Boston");
    expect(get(changes)).toMatchObject({
      count: 1,
      keys: new Set(["city"]),
      patch: { city: "Boston" },
    });
    expect(changes.isChanged("city")).toBe(true);
    expect(changes.originalOf("city")).toBe("Austin");

    changes.set("city", "Austin");
    expect(get(changes).count).toBe(0);
    expect(get(changes).patch).toEqual({});
  });

  it("compares nested values deeply, so an equal array is not a change", () => {
    const changes = createChangeSet(profile());
    changes.set("tags", ["ops"]);
    expect(get(changes).count).toBe(0);
    changes.update({ name: "Grace", tags: ["ops", "billing"] });
    expect(get(changes).patch).toEqual({
      name: "Grace",
      tags: ["ops", "billing"],
    });
  });

  it("discards one key or all of them", () => {
    const changes = createChangeSet(profile());
    changes.update({ name: "Grace", city: "Boston" });
    changes.discard("city");
    expect(get(changes).values).toEqual({ ...profile(), name: "Grace" });
    changes.discard();
    expect(get(changes).values).toEqual(profile());
    expect(get(changes).count).toBe(0);
  });

  it("drops a key the baseline never had on discard", () => {
    const changes = createChangeSet<Record<string, unknown>>({ name: "Ada" });
    changes.set("note", "VIP");
    expect(get(changes).count).toBe(1);
    changes.discard("note");
    expect("note" in get(changes).values).toBe(false);
  });

  it("moves the baseline on commit", () => {
    const changes = createChangeSet(profile());
    changes.set("city", "Boston");
    changes.commit();
    expect(get(changes).count).toBe(0);
    expect(changes.originalOf("city")).toBe("Boston");
    changes.set("city", "Austin");
    expect(get(changes).patch).toEqual({ city: "Austin" });
  });

  it("never changes the consumer's objects, or an earlier snapshot", () => {
    const initial = profile();
    const changes = createChangeSet(initial);
    const before = get(changes);
    changes.set("city", "Boston");
    changes.discard();
    expect(initial).toEqual(profile());
    expect(before.values).toEqual(profile());

    // An edit to the consumer's array after create doesn't move the baseline.
    initial.tags.push("billing");
    expect(changes.originalOf("tags")).toEqual(["ops"]);
  });

  it("emits nothing when a value equals the current one", () => {
    const changes = createChangeSet(profile());
    const seen = vi.fn();
    const unsubscribe = changes.subscribe(seen);
    seen.mockClear();
    changes.set("city", "Austin");
    changes.update({ name: "Ada", tags: ["ops"] });
    changes.discard("city");
    changes.discard();
    changes.commit();
    expect(seen).not.toHaveBeenCalled();
    changes.set("city", "Boston");
    expect(seen).toHaveBeenCalledTimes(1);
    unsubscribe();
  });

  it("takes a custom equality", () => {
    const changes = createChangeSet(
      { name: "Ada" },
      { equal: (a, b) => String(a).trim() === String(b).trim() },
    );
    changes.set("name", "Ada ");
    expect(get(changes).count).toBe(0);
  });

  it("runs with no window", () => {
    expect(typeof window).toBe("undefined");
    const changes = createChangeSet(profile());
    changes.set("name", "Grace");
    expect(get(changes).count).toBe(1);
  });
});
