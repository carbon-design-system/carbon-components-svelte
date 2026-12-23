<script lang="ts">
  import { TreeView } from "carbon-components-svelte";
  import type { ComponentProps } from "svelte";

  const params = new URLSearchParams(location.search);

  const nodes: ComponentProps<TreeView>["nodes"] = [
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
            { id: "pod", text: "accounts-api-7f9c5d-x2x9q", status: "failed" },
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
      hasChildren: true,
      holds: { "caution-minor": 12 },
    },
    { id: "ledger", text: "ledger", nodes: [{ id: "db", text: "db.yaml" }] },
    { id: "search", text: "search", status: "succeeded", badge: 4 },
  ];
</script>

<main
  dir={params.has("rtl") ? "rtl" : undefined}
  style:width="{Number(params.get('width') ?? 288)}px"
  style="box-sizing: border-box; padding: 1rem"
>
  <TreeView
    labelText="Services"
    {nodes}
    expandedIds={["accounts"]}
    virtualize={params.get("mode") === "virtual" ? true : undefined}
  />
</main>
