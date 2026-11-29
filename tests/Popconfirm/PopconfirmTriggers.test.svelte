<script lang="ts">
  import Button from "carbon-components-svelte/Button/Button.svelte";
  import Popconfirm from "carbon-components-svelte/Popconfirm/Popconfirm.svelte";
  import Tag from "carbon-components-svelte/Tag/Tag.svelte";

  let open = false;
  let tags = ["alpha", "beta"];
</script>

{#each tags as tag (tag)}
  <Popconfirm
    title="Remove {tag}?"
    confirmText="Remove"
    on:confirm={() => (tags = tags.filter((t) => t !== tag))}
  >
    <Tag type="blue">{tag}</Tag>
  </Popconfirm>
{/each}

<Popconfirm bind:open title="Controlled" confirmText="OK">
  <Button>Controlled</Button>
</Popconfirm>
<button type="button" on:click={() => (open = true)}>Open from outside</button>
