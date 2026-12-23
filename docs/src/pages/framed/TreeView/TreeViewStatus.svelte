<script>
  import { Button, Stack, TreeView } from "carbon-components-svelte";

  let treeView;

  const nodes = [
    {
      id: "accounts",
      text: "accounts",
      nodes: [
        {
          id: "accounts-api",
          text: "accounts-api",
          nodes: [
            { id: "config", text: "config.yaml", status: "caution-minor" },
            { id: "secrets", text: "secrets.yaml", status: "failed" },
            { id: "service", text: "service.yaml", status: "failed" },
          ],
        },
        {
          id: "accounts-worker",
          text: "accounts-worker",
          nodes: [{ id: "job", text: "nightly-job", status: "in-progress" }],
        },
      ],
    },
    {
      id: "billing",
      text: "billing",
      nodes: [{ id: "billing-api", text: "api.yaml", status: "caution-major" }],
    },
    { id: "ledger", text: "ledger", nodes: [{ id: "db", text: "db.yaml" }] },
  ];
</script>

<Stack gap={5}>
  <Button size="small" kind="tertiary" on:click={() => treeView.nextProblem()}>
    Next problem
  </Button>
  <TreeView
    bind:this={treeView}
    labelText="Services"
    {nodes}
    expandedIds={["accounts"]}
  />
</Stack>
