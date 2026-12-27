<script>
  import { preserveFocusSelection } from "carbon-components-svelte";
</script>

<label class="bx--label" for="cluster-name">Cluster name</label>
<input
  id="cluster-name"
  class="bx--text-input"
  value="prod-us-east-1"
  on:focus={(e) => e.currentTarget.select()}
  use:preserveFocusSelection={true}
/>
