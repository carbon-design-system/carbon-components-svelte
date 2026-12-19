<script lang="ts">
  import Select from "carbon-components-svelte/Select/Select.svelte";
  import SelectItem from "carbon-components-svelte/Select/SelectItem.svelte";
</script>

<Select labelText="Region" selected="us-east">
  <SelectItem value="us-east" text="US East" {...$$restProps} />
  <SelectItem value="eu-west" text="EU West" />
</Select>
