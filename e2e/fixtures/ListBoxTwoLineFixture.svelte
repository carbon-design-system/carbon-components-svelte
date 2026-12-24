<script lang="ts">
  import { ComboBox, Dropdown, MultiSelect } from "carbon-components-svelte";

  const params = new URLSearchParams(location.search);
  const long = params.has("long");

  const items = [
    { id: "prod", text: "Production", description: "Frankfurt, 14 clusters" },
    { id: "test", text: "Test", description: "Dallas, 3 clusters" },
    {
      id: "old",
      text: "Archive 2024",
      description: "Dallas, 1 cluster",
      disabled: true,
      disabledReason: "It is read-only since January",
    },
    { id: "own", text: "Sandbox" },
    ...Array.from({ length: long ? 200 : 0 }, (_, i) => ({
      id: `p${i}`,
      text: `Project ${i}`,
      description: `${i} clusters`,
    })),
  ];
  const props = {
    items,
    portalMenu: params.has("portal"),
    fluid: params.has("fluid"),
    wrapOptions: params.has("wrap"),
  };
</script>

<div
  style:display="grid"
  style:grid-template-columns="repeat(auto-fit, minmax(min(17rem, 100%), 17rem))"
  style:gap="1rem"
  style:align-items="start"
>
  <Dropdown {...props} labelText="Project" selectedId="prod" />
  <ComboBox {...props} labelText="Search a project" />
  <MultiSelect
    {...props}
    labelText="Projects"
    label="Choose projects"
    selectedIds={["prod"]}
  />
</div>
