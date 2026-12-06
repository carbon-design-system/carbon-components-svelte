<script>
  import {
    Button,
    Form,
    NumberRangeInput,
    Stack,
  } from "carbon-components-svelte";

  let form = null;
  let valid = true;
  let result = "";

  function submit(event) {
    event.preventDefault();
    // An invalid range still submits, so check `valid` first.
    const data = new FormData(form);
    result = valid
      ? `Posted: price_min=${data.get("price_min")}&price_max=${data.get("price_max")}`
      : "Not sent: fix the price range first.";
  }
</script>

<Form bind:ref={form} on:submit={submit}>
  <Stack gap={5}>
    <NumberRangeInput
      labelText="Price"
      min={0}
      max={1000}
      minName="price_min"
      maxName="price_max"
      value={[10, null]}
      bind:valid
    />
    <div>
      <Button type="submit">Apply filter</Button>
    </div>
    {#if result}
      <p>{result}</p>
    {/if}
  </Stack>
</Form>
