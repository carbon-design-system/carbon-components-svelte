<script>
  import {
    Box,
    Button,
    ImageCompare,
    Stack,
    Text,
  } from "carbon-components-svelte";
  // Sample photos drawn as SVG data URIs. Use your own image URLs.
  import { photo } from "../../../image-compare-samples";

  let value = 50;
  let moves = 0;
</script>

<Box maxWidth="40rem">
  <Stack gap={4}>
    <ImageCompare
      bind:value
      on:change={() => (moves += 1)}
      labelText="Denoised photo"
      beforeSrc={photo(false)}
      afterSrc={photo(true)}
      beforeAlt="Mountains at dusk, flat and noisy"
      afterAlt="The same mountains with the noise removed and the color restored"
    />
    <Stack orientation="horizontal" gap={3}>
      <Button size="small" kind="tertiary" on:click={() => (value = 0)}>
        Show after
      </Button>
      <Button size="small" kind="tertiary" on:click={() => (value = 50)}>
        Reset
      </Button>
      <Button size="small" kind="tertiary" on:click={() => (value = 100)}>
        Show before
      </Button>
    </Stack>
    <Text>Before shows {value}% of the frame. Divider moves: {moves}</Text>
  </Stack>
</Box>
