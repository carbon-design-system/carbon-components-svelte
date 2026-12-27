<script lang="ts">
  import ProgressBar from "carbon-components-svelte/ProgressBar/ProgressBar.svelte";
</script>

<ProgressBar
  labelText="Rich upload value"
  value={40}
  valueText="40 MB of 100 MB"
>
  <strong slot="valueChildren">40 MB / 100 MB</strong>
</ProgressBar>
