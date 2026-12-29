// @depends-on src/**/*.svelte

const sources = import.meta.glob<string>("../src/**/*.svelte", {
  query: "?raw",
  import: "default",
  eager: true,
});

// A `$:` block that compares a prop with its last value records the new value
// before it dispatches. If a listener throws, or sets the prop again, the
// block would otherwise fire the wrong event at the next change.
const BLOCK = /\$: if \(([^{]*?!==[^{]*)\{([\s\S]*?)\n {2}\}/g;
const PREVIOUS = /\bprev[A-Z]\w*/g;

it("records the last value of a prop before it dispatches", () => {
  const late = Object.entries(sources).flatMap(([file, source]) =>
    [...source.matchAll(BLOCK)].flatMap(([, condition, block]) => {
      const dispatched = block.indexOf("dispatch(");
      if (dispatched < 0) return [];
      return [...new Set(condition.match(PREVIOUS))]
        .filter((previous) => block.indexOf(`${previous} = `) > dispatched)
        .map((previous) => `${file}: ${previous}`);
    }),
  );

  expect(late).toEqual([]);
});
