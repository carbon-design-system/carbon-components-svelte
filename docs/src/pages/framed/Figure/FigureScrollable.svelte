<script>
  import { Figure } from "carbon-components-svelte";

  const steps = ["Read invoices", "Convert", "Compress", "Upload", "Notify"];
</script>

<Figure
  scrollable
  titleText="Nightly billing export"
  descriptionText="Runs at 02:00 UTC"
>
  <svg width="1180" height="64" role="img" aria-label={steps.join(", then ")}>
    {#each steps as step, index (step)}
      {#if index > 0}
        <line
          x1={index * 245 - 45}
          x2={index * 245}
          y1="32"
          y2="32"
          stroke="var(--cds-border-strong)"
        />
      {/if}
      <rect x={index * 245} width="200" height="64" fill="var(--cds-layer)" />
      <text
        x={index * 245 + 100}
        y="37"
        text-anchor="middle"
        font-size="14"
        fill="var(--cds-text-primary)">{step}</text
      >
    {/each}
  </svg>
</Figure>
