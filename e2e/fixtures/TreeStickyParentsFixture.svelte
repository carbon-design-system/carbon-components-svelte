<script lang="ts">
  import { TreeView } from "carbon-components-svelte";
  import type { TreeNode } from "carbon-components-svelte/TreeView/TreeView.svelte";
  import Folder from "carbon-icons-svelte/lib/Folder.svelte";

  const params = new URLSearchParams(location.search);
  const sticky = Number(params.get("parents") ?? 3);

  const services = ["accounts", "billing", "ledger", "payments"];
  const expandedIds: string[] = [];

  function branch(id: string, text: string, nodes: TreeNode<string>[]) {
    expandedIds.push(id);
    return { id, text, icon: Folder, badge: nodes.length, nodes };
  }

  function files(id: string) {
    return ["config.yaml", "deployment.yaml", "secrets.yaml"].map((text) => ({
      id: `${id}/${text}`,
      text,
    }));
  }

  const nodes = ["frankfurt", "dublin"].map((region) =>
    branch(
      region,
      region,
      services.map((service) =>
        branch(`${region}/${service}`, service, [
          ...["api", "scheduler", "worker"].map((part) =>
            branch(
              `${region}/${service}/${part}`,
              `${service}-${part}`,
              part === "worker"
                ? [
                    branch(`${region}/${service}/${part}/blue`, "blue", [
                      branch(
                        `${region}/${service}/${part}/blue/canary`,
                        "canary",
                        files(`${region}/${service}/${part}/blue/canary`),
                      ),
                    ]),
                  ]
                : files(`${region}/${service}/${part}`),
            ),
          ),
        ]),
      ),
    ),
  );
</script>

<main
  dir={params.has("rtl") ? "rtl" : undefined}
  style="box-sizing: border-box; width: 18rem; padding: 1rem"
>
  <TreeView
    labelText="Clusters"
    {nodes}
    {expandedIds}
    virtualize
    stickyParents={sticky}
    variant={params.has("ghost") ? "ghost" : undefined}
    size={params.has("compact") ? "compact" : "default"}
    selectionMode={params.has("checkbox") ? "checkbox" : undefined}
  />
</main>
