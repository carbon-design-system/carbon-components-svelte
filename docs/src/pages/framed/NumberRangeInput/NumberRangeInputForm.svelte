<script>
  import {
    Button,
    Form,
    NumberRangeInput,
    Stack,
  } from "carbon-components-svelte";

  let form = null;
  let result = "";

  function submit(event) {
    event.preventDefault();
    const data = new FormData(form);
    result = `Posted: price_min=${data.get("price_min")}&price_max=${data.get("price_max")}`;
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
      allowOpen={false}
      value={[10, null]}
    />
    <div>
      <Button type="submit">Apply filter</Button>
    </div>
    {#if result}
      <p>{result}</p>
    {/if}
  </Stack>
</Form>
