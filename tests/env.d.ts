// A file imported with `?raw` is its source text, as Bun loads it.
declare module "*?raw" {
  const source: string;
  export default source;
}
