<script lang="ts">
  import Button from "carbon-components-svelte/Button/Button.svelte";
  import Popconfirm from "carbon-components-svelte/Popconfirm/Popconfirm.svelte";
  import Tag from "carbon-components-svelte/Tag/Tag.svelte";

  let open = false;
  let tags = ["alpha", "beta"];
  let filters = ["qa"];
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

{#each filters as filter (filter)}
  <Popconfirm
    title="Remove {filter}?"
    confirmText="Remove"
    on:confirm={() => (filters = filters.filter((f) => f !== filter))}
  >
    <Tag type="blue" filter title="Remove {filter}">{filter}</Tag>
  </Popconfirm>
{/each}

<Popconfirm bind:open title="Controlled" confirmText="OK">
  <Button>Controlled</Button>
</Popconfirm>
<button type="button" on:click={() => (open = true)}>Open from outside</button>
