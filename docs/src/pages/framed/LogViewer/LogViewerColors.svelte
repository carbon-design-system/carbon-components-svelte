<script>
  import { LogViewer } from "carbon-components-svelte";

  const ESC = "\u001b";
  const red = `${ESC}[31m`;
  const green = `${ESC}[32m`;
  const yellow = `${ESC}[33m`;
  const cyan = `${ESC}[36m`;
  const bold = `${ESC}[1m`;
  const dim = `${ESC}[2m`;
  const end = `${ESC}[0m`;

  const items = [
    `${bold}vitest run${end}`,
    `${green}✓${end} ledger/post.test.ts ${dim}(14 tests) 212 ms${end}`,
    `${green}✓${end} ledger/rounding.test.ts ${dim}(31 tests) 88 ms${end}`,
    `${yellow}○${end} payments/refund.test.ts ${dim}(9 tests, 2 skipped)${end}`,
    `${red}✗${end} payments/retry.test.ts ${dim}(6 tests) 1,204 ms${end}
  ${bold}${red}AssertionError${end}: expected 3 attempts, got 2
    ${green}- Expected  3${end}
    ${red}+ Received  2${end}
    ${dim}at${end} ${cyan}payments/retry.test.ts:41:22${end}`,
    `${bold}Tests${end}  ${red}1 failed${end}, ${green}57 passed${end}, ${yellow}2 skipped${end}`,
  ].map((text, index) => ({ text, number: index + 1 }));
</script>

<LogViewer labelText="Test report" followEnd={false} {items} />
