<script lang="ts">
  import ActionSet from "carbon-components-svelte/ActionSet/ActionSet.svelte";
  import Button from "carbon-components-svelte/Button/Button.svelte";
  import Popconfirm from "carbon-components-svelte/Popconfirm/Popconfirm.svelte";
</script>

<ActionSet size="lg">
  <Popconfirm title="Send back" let:toggle>
    <Button kind="secondary" on:click={toggle}>Send back</Button>
  </Popconfirm>
  <Button>Approve</Button>
</ActionSet>
