<script lang="ts">
  import Modal from "carbon-components-svelte/Modal/Modal.svelte";
  import TreeView from "carbon-components-svelte/TreeView/TreeView.svelte";
  import type { ComponentProps } from "svelte";

  export let virtualize: ComponentProps<TreeView>["virtualize"] = undefined;
  export let onClose: () => void = () => {};
</script>

<Modal open passiveModal modalHeading="Move report" on:close={onClose}>
  <TreeView
    labelText="Folders"
    nodes={[
      { id: "finance", text: "Finance" },
      { id: "legal", text: "Legal" },
    ]}
    {virtualize}
  />
</Modal>
