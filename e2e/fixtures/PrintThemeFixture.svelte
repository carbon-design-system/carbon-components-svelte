<script lang="ts">
  import "carbon-components-svelte/css/viz.css";
  import "carbon-components-svelte/css/prose.css";
  import "carbon-components-svelte/css/syntax-tokens.css";
  import BigNumber from "carbon-components-svelte/BigNumber/BigNumber.svelte";
  import Button from "carbon-components-svelte/Button/Button.svelte";
  import CodeSnippet from "carbon-components-svelte/CodeSnippet/CodeSnippet.svelte";
  import DataTable from "carbon-components-svelte/DataTable/DataTable.svelte";
  import InlineNotification from "carbon-components-svelte/Notification/InlineNotification.svelte";
  import Prose from "carbon-components-svelte/Prose/Prose.svelte";
  import Stack from "carbon-components-svelte/Stack/Stack.svelte";
  import Tag from "carbon-components-svelte/Tag/Tag.svelte";
  import TextInput from "carbon-components-svelte/TextInput/TextInput.svelte";
  import Theme from "carbon-components-svelte/Theme/Theme.svelte";
  import Tile from "carbon-components-svelte/Tile/Tile.svelte";
  import { BarChart } from "carbon-components-svelte/viz";

  type CarbonTheme = "white" | "g10" | "g80" | "g90" | "g100";

  const params = new URLSearchParams(window.location.search);
  const theme = (params.get("theme") ?? "g100") as CarbonTheme;
  const tokens = JSON.parse(params.get("tokens") ?? "{}");
  const zone = params.get("zone") as CarbonTheme | null;

  const headers = [
    { key: "region", value: "Region" },
    { key: "requests", value: "Requests" },
    { key: "errors", value: "Errors" },
  ] as const;
  const rows = [
    { id: "a", region: "Frankfurt", requests: 48_210, errors: 212 },
    { id: "b", region: "Osaka", requests: 31_904, errors: 88 },
    { id: "c", region: "Montreal", requests: 27_355, errors: 341 },
    { id: "d", region: "São Paulo", requests: 12_070, errors: 19 },
  ];
</script>

<Theme {theme} {tokens}>
  <Stack
    tag="main"
    gap={6}
    class={zone ? `bx--theme-zone bx--${zone}` : undefined}
  >
    <h1>Requests in December</h1>
    <BigNumber labelText="Requests" value={119_539} fullNumber />
    <DataTable
      title="Requests by region"
      description="December 1 to 31, 2026"
      {headers}
      {rows}
    />
    <BarChart
      data={rows}
      x="region"
      y="errors"
      title="Errors by region"
      labels="outside"
      height={220}
    />
    <Tile>Osaka moved to the new gateway on December 12.</Tile>
    <CodeSnippet type="multi" code={"region: osaka\ngateway: v3"} />
    <Button kind="tertiary">Open the report</Button>
    <Button kind="ghost">Add a region</Button>
    <TextInput
      labelText="Limit for Montreal"
      helperText="Errors in a month"
      value="3oo"
      invalid
      invalidText="Enter a number"
    />
    <Tag type="red">Over the limit</Tag>
    <InlineNotification
      lowContrast
      kind="warning"
      title="Montreal is over its limit."
      subtitle="341 errors, 300 allowed."
      hideCloseButton
    />
    <Prose>
      <blockquote data-alert="note">
        <p>Counts are final on January 5.</p>
      </blockquote>
    </Prose>
  </Stack>
</Theme>
