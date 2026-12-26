<script>
  import { applyTreeMove, TreeView } from "carbon-components-svelte";

  let nodes = [
    {
      id: "start",
      text: "Getting started",
      nodes: [
        { id: "install", text: "Install the agent" },
        { id: "account", text: "Create an account" },
        { id: "first", text: "Send your first payment" },
      ],
    },
    {
      id: "operate",
      text: "Operations",
      nodes: [
        { id: "monitor", text: "Monitor settlements" },
        { id: "rotate", text: "Rotate keys" },
      ],
    },
    { id: "glossary", text: "Glossary" },
  ];
</script>

<TreeView
  labelText="Table of contents"
  {nodes}
  expandedIds={["start", "operate"]}
  movable
  ordered
  on:move={({ detail }) => {
    nodes = applyTreeMove(nodes, detail);
  }}
/>
