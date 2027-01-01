<script lang="ts">
  import { LogViewer } from "carbon-components-svelte";

  const params = new URLSearchParams(location.search);
  const ESC = "\u001b";
  /** `{31}` stands for the code that starts red. */
  const coded = (text: string) => text.replace(/\{([^}]*)\}/g, `${ESC}[$1m`);

  const report = [
    "{1}vitest run{} {2}v4.0.3{}",
    "{32}✓{} ledger/post.test.ts {2}(14 tests) 212 ms{}",
    "{32}✓{} ledger/rounding.test.ts {2}(31 tests) 88 ms{}",
    "{33}○{} payments/refund.test.ts {2}(9 tests | {33}2 skipped{39}) 140 ms{}",
    `{31}✗{} payments/retry.test.ts {2}(6 tests | {31}1 failed{39}) 1,204 ms{}
  {1;31}AssertionError{}: expected 3 attempts, got 2
    {32}- Expected  3{}
    {31}+ Received  2{}
    {2}at {36}payments/retry.test.ts:41:22{}`,
    "{1}Tests{}  {1;31}1 failed{} | {1;32}57 passed{} | {33}2 skipped{}",
    `{34}info{} report at ${ESC}]8;;https://ci.example/7${ESC}\\ci.example/7${ESC}]8;;${ESC}\\`,
  ];
  const swatches = [
    "{31}red{} {32}green{} {33}yellow{} {34}blue{} {35}purple{} {36}cyan{}",
    "{1;31}red{32} green{33} yellow{34} blue{35} purple{36} cyan{}",
    "{91}red{92} green{93} yellow{94} blue{95} purple{96} cyan{}",
    "{30}black{} {37}white{} {90}bright black{} {2}dim{} {1}bold{} plain",
  ];
  const texts = params.has("swatches")
    ? [...swatches, ...swatches, ...swatches]
    : report;
  const items = texts.map((text, i) => ({
    id: i + 1,
    number: i + 1,
    text: coded(text),
  }));
</script>

<LogViewer
  labelText="Test report"
  followEnd={false}
  {items}
  searchText={params.get("search") ?? ""}
  selection={params.has("marked") ? { from: 5, to: 8 } : null}
/>
