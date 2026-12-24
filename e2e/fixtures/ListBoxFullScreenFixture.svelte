<script lang="ts">
  import {
    ComboBox,
    matchWords,
    Modal,
    MultiSelect,
  } from "carbon-components-svelte";

  const params = new URLSearchParams(location.search);
  const sites = ["syd", "fra", "dal", "tok"];
  const count = Number(params.get("count") ?? 24);
  const items = Array.from({ length: count }, (_, i) => ({
    id: `s${i}`,
    text: `${i % 3 === 0 ? "db" : "auth"}-prod-${sites[i % 4]}-${String(i + 1).padStart(4, "0")}`,
  }));
  const props = {
    items,
    search: matchWords,
    fullScreen: !params.has("off"),
    placeholder: `Search ${count} servers`,
    fluid: params.has("fluid"),
  };

  let open = params.has("modal");
</script>

<h1>Move servers</h1>
{#if params.has("modal")}
  <Modal
    bind:open
    modalHeading="Move servers"
    primaryButtonText="Move"
    secondaryButtonText="Cancel"
  >
    <ComboBox {...props} labelText="Server" selectedId="s3" />
  </Modal>
{:else}
  <!-- A box that would cut off a fixed child. -->
  <div style:transform="translateX(0)" style:overflow="hidden">
    <ComboBox {...props} labelText="Server" selectedId="s3" />
    <MultiSelect
      {...props}
      filterable
      labelText="Servers"
      selectedIds={["s3", "s4", "s5"]}
    />
  </div>
{/if}
