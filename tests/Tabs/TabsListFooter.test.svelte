<script lang="ts">
  import Tab from "carbon-components-svelte/Tabs/Tab.svelte";
  import Tabs from "carbon-components-svelte/Tabs/Tabs.svelte";

  export let keep = ["b"];

  let files = ["a", "b", "c", "d"];
</script>

<Tabs overflow="list" selectedId="b">
  {#each files as file (file)}
    <Tab id={file} label="{file}.ts" />
  {/each}
  <button
    slot="listFooter"
    let:close
    type="button"
    on:click={() => {
      files = files.filter((file) => keep.includes(file));
      close();
    }}>Close others</button
  >
</Tabs>
