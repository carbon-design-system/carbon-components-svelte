<script>
  import { PaginationNav, queryParam } from "carbon-components-svelte";

  const total = 10;

  const page = queryParam("page", {
    defaultValue: 1,
    parse: (raw) => {
      const value = Number(raw);
      return Number.isInteger(value) && value >= 1 && value <= total
        ? value
        : undefined;
    },
  });
</script>

<PaginationNav
  {total}
  shown={6}
  page={$page}
  pageHref={(page) => `?page=${page}`}
/>
