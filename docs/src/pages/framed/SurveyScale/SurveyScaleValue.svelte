<script>
  import { Stack, SurveyScale } from "carbon-components-svelte";

  let value;
</script>

<Stack gap={5}>
  <SurveyScale
    preset="csat"
    legendText="How satisfied are you with the new billing page?"
    bind:value
  />
  <p>value: {value ?? "(no answer)"}</p>
</Stack>
