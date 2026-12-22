<script lang="ts">
  import ItemLabel from "carbon-components-svelte/ItemLabel/ItemLabel.svelte";

  export let onClick: (event: MouseEvent) => void = () => {};
</script>

<ItemLabel
  titleText="Ada Lovelace"
  subtitleText="ada@example.com"
  href="/people/ada"
  on:click={onClick}
/>
