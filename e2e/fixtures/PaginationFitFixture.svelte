<script lang="ts">
  import { Pagination, PaginationSkeleton } from "carbon-components-svelte";
</script>

<!-- Pagination in boxes narrower than md (672px), and one wider. -->
{#each [200, 320, 480, 800] as width}
  <div data-testid="pagination-{width}" style="width: {width}px; margin: 1rem;">
    <Pagination totalItems={120} pageSize={10} pageSizes={[10, 20]} page={3} />
  </div>
{/each}

<!-- Skeletons in the same boxes. -->
{#each [320, 800] as width}
  <div data-testid="skeleton-{width}" style="width: {width}px; margin: 1rem;">
    <PaginationSkeleton />
  </div>
{/each}

<!-- Simple pagination in a flex row. -->
<div
  data-testid="simple-flex-row"
  style="display: flex; align-items: center; justify-content: space-between; margin: 1rem;"
>
  <strong data-testid="simple-flex-title">Letters</strong>
  <Pagination simple totalItems={64} pageSize={1} pageSizes={[1]} />
</div>
