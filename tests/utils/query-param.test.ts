import { get } from "svelte/store";
import { queryParam } from "../../src/utils/query-param.js";

describe("queryParam", () => {
  beforeEach(() => {
    history.replaceState(null, "", "/");
  });

  it("reads the initial value from the URL", () => {
    history.replaceState(null, "", "/?tab=settings");
    expect(get(queryParam("tab", { defaultValue: "overview" }))).toBe(
      "settings",
    );
  });

  it("falls back to the default when the parameter is missing", () => {
    expect(get(queryParam("tab", { defaultValue: "overview" }))).toBe(
      "overview",
    );
  });

  it("coerces by the type of the default value", () => {
    history.replaceState(null, "", "/?page=3&open=true&bad=abc");
    expect(get(queryParam("page", { defaultValue: 1 }))).toBe(3);
    expect(get(queryParam("open", { defaultValue: false }))).toBe(true);
    expect(get(queryParam("bad", { defaultValue: 1 }))).toBe(1);
  });

  it("uses parse and falls back when it returns undefined", () => {
    history.replaceState(null, "", "/?tab=bogus");
    const store = queryParam("tab", {
      defaultValue: "overview",
      parse: (raw) => (raw === "settings" ? raw : undefined),
    });
    expect(get(store)).toBe("overview");
  });

  it("set writes the parameter and keeps other parameters", () => {
    history.replaceState(null, "", "/?q=a");
    const store = queryParam("tab", { defaultValue: "overview" });
    store.set("settings");
    expect(get(store)).toBe("settings");
    expect(location.search).toBe("?q=a&tab=settings");
  });

  it("setting the default value removes the parameter", () => {
    history.replaceState(null, "", "/?tab=settings");
    const store = queryParam("tab", { defaultValue: "overview" });
    store.set("overview");
    expect(location.search).toBe("");
  });

  it("replaces history instead of pushing", () => {
    const length = history.length;
    const store = queryParam("page", { defaultValue: 1 });
    store.set(2);
    store.update((page) => page + 1);
    expect(location.search).toBe("?page=3");
    expect(history.length).toBe(length);
  });

  it("uses a custom replace and serialize", () => {
    const replace = vi.fn();
    const store = queryParam("ids", {
      defaultValue: [] as string[],
      parse: (raw) => raw.split(","),
      serialize: (ids) => ids.join(","),
      replace,
    });
    store.set(["a", "b"]);
    expect(replace).toHaveBeenCalledWith(`${location.origin}/?ids=a%2Cb`);
  });

  it("doesn't serialize a `null` default", () => {
    history.replaceState(null, "", "/?q=a");
    const store = queryParam("lines", {
      defaultValue: null,
      parse(raw) {
        const [from, to] = raw.split("-").map(Number);
        return to ? { from, to } : undefined;
      },
      serialize: ({ from, to }) => `${from}-${to}`,
    });
    store.set({ from: 2, to: 4 });
    expect(location.search).toBe("?q=a&lines=2-4");
    store.set(null);
    expect(location.search).toBe("?q=a");
  });

  it("serializes `null` when it isn't the default", () => {
    const store = queryParam<string | null>("owner", {
      defaultValue: "me",
      serialize: (owner) => owner ?? "nobody",
    });
    store.set(null);
    expect(location.search).toBe("?owner=nobody");
  });

  it("skips replace when the URL is unchanged", () => {
    history.replaceState(null, "", "/?tab=settings");
    const replace = vi.fn();
    const store = queryParam("tab", { defaultValue: "overview", replace });
    store.set("settings");
    expect(replace).not.toHaveBeenCalled();
  });

  it("stays on the page when a shared link is closed", () => {
    history.replaceState(null, "", "/?item=5&status=open");
    const back = vi.spyOn(history, "back");
    const { length } = history;
    const store = queryParam("item", { defaultValue: "", addHistory: true });
    store.set("");
    expect(location.search).toBe("?status=open");
    expect(back).not.toHaveBeenCalled();
    store.set("6");
    expect(history.length).toBe(length + 1);
    back.mockRestore();
  });

  it("leaves each history entry to a router's `push` and `replace`", () => {
    const calls: string[] = [];
    const store = queryParam("item", {
      defaultValue: "",
      addHistory: true,
      push: (href) => {
        calls.push(`push ${new URL(href).search}`);
        history.pushState(null, "", href);
      },
      replace: (href) => {
        calls.push(`replace ${new URL(href).search}`);
        history.replaceState(null, "", href);
      },
    });
    store.set("1");
    store.set("2");
    store.set("");
    expect(calls).toEqual(["push ?item=1", "replace ?item=2", "replace "]);
  });

  it("warns once about `addHistory` with `replace` alone", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const options = { defaultValue: "", addHistory: true, replace: () => {} };
    queryParam("item", options);
    queryParam("item", options);
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });

  it("re-reads the URL on popstate while subscribed", () => {
    const store = queryParam("tab", { defaultValue: "overview" });
    const values: string[] = [];
    const unsubscribe = store.subscribe((value) => values.push(value));

    history.replaceState(null, "", "/?tab=activity");
    window.dispatchEvent(new PopStateEvent("popstate"));
    expect(values).toEqual(["overview", "activity"]);

    unsubscribe();
    history.replaceState(null, "", "/?tab=settings");
    window.dispatchEvent(new PopStateEvent("popstate"));
    // The listener is gone: the store keeps the last value it saw.
    expect(get(store)).toBe("activity");
  });
});
