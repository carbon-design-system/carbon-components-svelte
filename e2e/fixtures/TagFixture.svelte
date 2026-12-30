<script lang="ts">
  import { Tag, TagSet } from "carbon-components-svelte";
  import Add from "carbon-icons-svelte/lib/Add.svelte";

  let showTag = true;
  let pointerTags = ["Alpha", "Beta", "Gamma"];

  const longLabel = "status:active AND region:us-south AND service:storage";
</script>

{#if showTag}
  <Tag
    data-testid="tag-filter"
    filter={true}
    title="Clear filter"
    on:close={() => (showTag = false)}
  >
    Carbon
  </Tag>
{/if}

<div data-testid="tag-pointer-focus">
  <TagSet>
    {#each pointerTags as tag (tag)}
      <Tag
        filter
        title="Remove"
        on:close={() => (pointerTags = pointerTags.filter((t) => t !== tag))}
        >{tag}</Tag
      >
    {/each}
  </TagSet>
</div>

<Tag data-testid="tag-static">Static tag</Tag>

<Tag data-testid="tag-icon" icon={Add}>With icon</Tag>
<Tag data-testid="tag-icon-lg" size="lg" icon={Add}>Large with icon</Tag>

<!-- A composite, such as a card that is one tab stop, passes tabindex="-1". -->
<div data-testid="tag-focus-order">
  <button type="button">Before</button>
  <TagSet multiline>
    <Tag tabindex={-1}>{longLabel} one</Tag>
    <Tag tabindex={-1}>{longLabel} two</Tag>
    <Tag>{longLabel} three</Tag>
  </TagSet>
  <button type="button">After</button>
</div>

<div data-testid="tag-counts" class="counts">
  {#each ["xs", "sm", "default", "lg"] as const as size (size)}
    <Tag count {size} type="red" data-testid="count-{size}">
      2<span class="bx--visually-hidden"> problems</span>
    </Tag>
    <Tag count {size} type="red">14</Tag>
    <Tag count {size} type="red">99+</Tag>
  {/each}
  <Tag count size="xs">8</Tag>
  <Tag count size="xs" type="outline">8</Tag>
  <Tag count size="xs" type="blue" interactive>8</Tag>
</div>

<style>
  .counts {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem;
    padding: 0.5rem;
  }
</style>
