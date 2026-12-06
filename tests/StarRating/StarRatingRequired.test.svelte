<script lang="ts">
  import StarRating from "carbon-components-svelte/StarRating/StarRating.svelte";

  export let id: string | undefined = undefined;
  export let required = true;
  export let requiredInvalidText: string | undefined = undefined;
  export let invalid = false;
  export let invalidText = "";
</script>

<form data-testid="form">
  <StarRating
    {id}
    {required}
    {invalid}
    {invalidText}
    {...requiredInvalidText ? { requiredInvalidText } : {}}
    name="rating"
    legendText="Overall rating"
  />
</form>
