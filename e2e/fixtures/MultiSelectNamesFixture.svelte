<script lang="ts">
  import { MultiSelect } from "carbon-components-svelte";

  const params = new URLSearchParams(location.search);
  const sites = ["syd", "fra", "dal", "tok"];
  const servers = Array.from(
    { length: Number(params.get("count") ?? 24) },
    (_, i) => ({
      id: `s${i}`,
      text: `${i % 3 === 0 ? "db" : "auth"}-prod-${sites[i % 4]}-${String(i + 1).padStart(4, "0")}`,
    }),
  );
  const items = [{ id: "all", text: "All", isSelectAll: true }, ...servers];
  const regions = ["Dallas", "Frankfurt", "Madrid", "Osaka", "Sydney"].map(
    (text) => ({ id: text, text }),
  );
  const props = {
    selectionDisplay: "names" as const,
    portalMenu: params.has("portal"),
    fluid: params.has("fluid"),
  };
</script>

<div
  style:display="grid"
  style:grid-template-columns="repeat(auto-fit, minmax(min(17rem, 100%), 17rem))"
  style:gap="1rem"
  style:align-items="start"
>
  <MultiSelect
    {...props}
    {items}
    filterable
    labelText="Servers"
    placeholder="Search {servers.length} servers"
    selectAllText={(count, query) =>
      query ? `All ${count} that match` : `All ${count} servers`}
    selectedIds={["s3", "s4", "s5", "s6", "s7", "s8", "s9"]}
  />
  <MultiSelect
    {...props}
    items={regions}
    maxSelectedItems={4}
    labelText="Regions"
    label="Choose regions"
    selectedIds={["Dallas", "Frankfurt", "Madrid", "Osaka"]}
  />
  <MultiSelect
    {...props}
    items={regions}
    labelText="Zones"
    label="Choose zones"
    disabled={params.has("disabled")}
    readonly={params.has("readonly")}
    invalid={params.has("invalid")}
    invalidText="Choose other zones"
    selectedIds={["Dallas"]}
  />
</div>
