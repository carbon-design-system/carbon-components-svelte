<script lang="ts">
  import { TreeView } from "carbon-components-svelte";

  const nodes = [
    {
      id: "projects",
      text: "Datenschutzgrundverordnungskonformitätsprüfung",
      nodes: [
        {
          id: "leaf",
          text: "https://api.example.com/v2/organizations/8f14e45fceea167a",
        },
      ],
    },
    { id: "short", text: "README.md" },
  ];
</script>

<div data-testid="tree" style="width: 14rem">
  <TreeView labelText="Files" {nodes} expandedIds={["projects"]} />
</div>

<div data-testid="tree-virtual" style="width: 14rem">
  <TreeView
    labelText="Virtual files"
    {nodes}
    expandedIds={["projects"]}
    virtualize
  />
</div>

<div data-testid="tree-rtl" dir="rtl" style="width: 14rem">
  <TreeView
    labelText="Right-to-left files"
    nodes={[
      { id: "latin", text: "settlement-schedule-frankfurt.yaml" },
      { id: "arabic", text: "جدول التسويات الشهرية لفرع فرانكفورت الرئيسي" },
    ]}
  />
</div>
