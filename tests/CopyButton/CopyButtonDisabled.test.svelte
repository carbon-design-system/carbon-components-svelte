<script lang="ts">
  import CopyButton from "carbon-components-svelte/CopyButton/CopyButton.svelte";

  export let disabled = false;
  export let groupDisabled = false;
</script>

<fieldset disabled={groupDisabled}>
  <CopyButton text="us-east-1" iconDescription="Copy region" {disabled} />
</fieldset>
