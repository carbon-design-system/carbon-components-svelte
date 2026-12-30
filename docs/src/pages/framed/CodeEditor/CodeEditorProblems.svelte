<script>
  import { CodeEditor } from "carbon-components-svelte";
  import { tokenize } from "carbon-components-svelte/syntax";

  let value = `import { Pool } from "pg";

export const pool = new Pool({
  host: "ledger-db.eu-de.internal",
  max: 20,
  idleTimeoutMillis: "30s",
});
`;

  // Stands in for the checker of your language.
  function check(code) {
    return code.split("\n").flatMap((text, i) => {
      const start = text.indexOf('"30s"');
      if (start === -1) return [];
      return {
        line: i + 1,
        column: start + 1,
        endColumn: start + 6,
        text: "Needs a number of milliseconds",
        fix: { text: "Use 30_000", value: "30_000" },
      };
    });
  }

  $: problems = check(value);
</script>

<CodeEditor
  bind:value
  labelText="pool.ts"
  language="ts"
  highlight={tokenize}
  height="14rem"
  {problems}
/>
