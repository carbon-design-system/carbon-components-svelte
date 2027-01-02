<script>
  import {
    Button,
    ButtonSet,
    ProgressBar,
    Stack,
  } from "carbon-components-svelte";
  import { onMount } from "svelte";

  const max = 328;
  let value = 0;
  let interval;

  onMount(() => () => clearInterval(interval));

  $: helperText =
    value > 0 ? `${value.toFixed(0)}MB of ${max}MB` : "Press start";
  $: if (value === max) helperText = "Done";
  $: status = value === max ? "finished" : "active";
</script>

<Stack gap={8}>
  <ProgressBar labelText="Upload status" {value} {max} {helperText} {status} />
  <ButtonSet>
    <Button
      disabled={value > 0}
      on:click={() => {
        interval = setInterval(() => {
          const delta = Math.random() * 10;

          if (value + delta < max) {
            value += delta;
          } else {
            value = max;
            clearInterval(interval);
          }
        }, 30);
      }}
    >
      Start
    </Button>
    <Button
      kind="tertiary"
      disabled={value !== max}
      on:click={() => (value = 0)}
    >
      Reset
    </Button>
  </ButtonSet>
</Stack>
