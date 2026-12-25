<script>
  import {
    AppliedFilters,
    Box,
    defineFacets,
    FilterPanel,
    filtersFromSearchParams,
    filtersToSearchParams,
    Stack,
  } from "carbon-components-svelte";

  const facets = defineFacets([
    {
      key: "bank",
      label: "Bank",
      type: "list",
      options: [
        { value: "Banca Adriatica" },
        { value: "Banco del Norte" },
        { value: "Crédit Lumière" },
        { value: "Polder Spaarbank" },
      ],
    },
    {
      key: "amount",
      label: "Amount, €",
      type: "number",
      edges: [0, 50, 100, 500, 1000, 5000, 20000],
    },
    { key: "sent", label: "Sent", type: "date" },
  ]);

  // The part after the question mark, as from `location.search`.
  let search = "bank=Banca+Adriatica&bank=Altbank&amount=1000..";
  let filters = filtersFromSearchParams(facets, search);

  $: search = String(filtersToSearchParams(facets, filters));
</script>

<Box display="flex" gap={5}>
  <Box width="17.5rem" minWidth="17.5rem">
    <FilterPanel {facets} bind:filters />
  </Box>
  <Stack gap={5}>
    <AppliedFilters {facets} bind:filters />
    <code>?{search}</code>
  </Stack>
</Box>
