<script>
  import { CodeEditor, Search, Stack, Text } from "carbon-components-svelte";

  let searchText = "region";
  let matches = [];
  let currentMatch = null;
  const value = `select region, count(*)
from payments
where region like 'eu-%'
group by region`;
</script>

<Stack gap={5}>
  <Search bind:value={searchText} labelText="Find in the query" />
  <CodeEditor
    bind:matches
    bind:currentMatch
    {searchText}
    {value}
    readonly
    labelText="Query"
    height="auto"
  />
  <Text>
    {currentMatch
      ? `${matches.length} in the query, the first in line ${currentMatch.line}`
      : "Not in the query"}
  </Text>
</Stack>
