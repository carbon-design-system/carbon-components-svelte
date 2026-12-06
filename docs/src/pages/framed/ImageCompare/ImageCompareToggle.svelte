<script>
  import { Box, ImageCompare, Stack, Text } from "carbon-components-svelte";
  // Sample screenshots drawn as SVG data URIs. Use your own image URLs.
  import { dashboard } from "../../../image-compare-samples";

  let selected = "before";
</script>

<Box maxWidth="40rem">
  <Stack gap={4}>
    <ImageCompare
      mode="toggle"
      bind:selected
      beforeText="Baseline"
      afterText="Current"
      beforeSrc={dashboard(false)}
      afterSrc={dashboard(true)}
      beforeAlt="Dashboard in the baseline build"
      afterAlt="Dashboard in the current build, with a red card and a blue bar"
    />
    <Text>Showing {selected === "before" ? "baseline" : "current"}</Text>
  </Stack>
</Box>
