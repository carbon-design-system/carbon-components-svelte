<script lang="ts">
  import { CodeSnippet, DiffViewer } from "carbon-components-svelte";
  import { tokenize } from "carbon-components-svelte/syntax";
  import "carbon-components-svelte/css/syntax-tokens.css";
  import "carbon-components-svelte/css/syntax.css";

  const path =
    "com.example.warehouse.inventory.connection.pool.PoolConfigurationWithMetricsAndRetries";
  const code = [
    "class Pool {",
    "    config.setMaximumPoolSize(settings.size());",
    "\tconfig.setConnectionTimeoutMillis(settings.wait());",
    "    --max-connection-lifetime=1800",
    "",
    "    return new HikariDataSource(config);",
    "}",
    path,
    `    ${path}`,
  ].join("\n");
  const call = "settle(batch.entries, { currency, retries: 3 });";
  const indents = [0, 4, 12, 20, 40, 60];
  const spaces = indents.map((columns) => " ".repeat(columns) + call);
  const tabs = [1, 2, 3, 9].map((count) => "\t".repeat(count) + call);
  const deep = [...spaces, `${" ".repeat(20)}}`, ...tabs].join("\n");
  const previousCode = code.replaceAll("Maximum", "Minimum");
  const diff = [
    " class Pool {",
    "-    config.setMinimumPoolSize(settings.size());",
    "+    config.setMaximumPoolSize(settings.size());",
    " }",
  ].join("\n");
</script>

<!-- Lines whose first word is too long for the row it starts on. -->
<div class="narrow">
  <div data-testid="plain">
    <CodeSnippet type="multi" wrapText expanded {code} />
  </div>
  <div data-testid="numbers">
    <CodeSnippet
      type="multi"
      wrapText
      expanded
      lineNumbers
      highlightLines="2"
      {code}
    />
  </div>
  <div data-testid="diff">
    <CodeSnippet type="multi" wrapText expanded lineNumbers diff code={diff} />
  </div>
  <div data-testid="viewer">
    <DiffViewer
      fileName="Pool.java"
      language="ts"
      highlight={tokenize}
      oldText={previousCode}
      newText={code}
    />
  </div>
</div>
<!-- Lines whose indent takes much of the row, or more. -->
<div class="narrow">
  <div data-testid="deep-numbers">
    <CodeSnippet type="multi" wrapText expanded lineNumbers code={deep} />
  </div>
  <div data-testid="deep-tabs" style:tab-size="4">
    <CodeSnippet
      type="multi"
      wrapText
      expanded
      lineNumbers
      code={tabs.join("\n")}
    />
  </div>
  <div data-testid="deep-viewer">
    <DiffViewer fileName="settle.ts" newText={deep} />
  </div>
</div>
<div data-testid="split">
  <DiffViewer
    fileName="Pool.java"
    sideBySide
    oldText={previousCode}
    newText={code}
  />
</div>

<style>
  .narrow {
    display: grid;
    align-items: start;
    gap: 2rem;
    grid-template-columns: repeat(auto-fill, 20rem);
    margin-block-end: 2rem;
  }
</style>
