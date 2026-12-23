<script>
  import { TreeView } from "carbon-components-svelte";

  let activeId = "secrets";
  let expandedIds = ["clusters", "frankfurt", "payments"];

  const nodes = [
    {
      id: "clusters",
      text: "Clusters",
      nodes: [
        {
          id: "frankfurt",
          text: "openshift-frankfurt",
          nodes: [
            {
              id: "payments",
              text: "payments-core",
              badge: 3,
              badgeDescription: "3 items",
              nodes: [
                { id: "config", text: "config-map.yaml" },
                { id: "schedule", text: "settlement-schedule.yaml" },
                { id: "secrets", text: "secrets.yaml" },
              ],
            },
            { id: "ledger", text: "ledger", nodes: [] },
          ],
        },
        { id: "dallas", text: "openshift-dallas", nodes: [] },
      ],
    },
    { id: "access", text: "access-policies.yaml" },
  ];
</script>

<TreeView
  labelText="Resources"
  {nodes}
  levelsBelow="md"
  bind:activeId
  bind:expandedIds
/>
