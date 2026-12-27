<script lang="ts">
  import Button from "carbon-components-svelte/Button/Button.svelte";
  import Form from "carbon-components-svelte/Form/Form.svelte";

  export let preventDefault = false;
</script>

<Form
  data-testid="form"
  on:submit={(e) => {
    if (preventDefault) {
      e.preventDefault();
    }
    console.log("submit", e);
  }}
  on:reset={(e) => {
    console.log("reset", e);
  }}
>
  <Button type="reset" kind="secondary">Reset</Button>
</Form>
