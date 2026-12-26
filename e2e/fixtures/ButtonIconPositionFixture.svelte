<script lang="ts">
  import { Button } from "carbon-components-svelte";
  import Save from "carbon-icons-svelte/lib/Save.svelte";

  const kinds = ["primary", "tertiary", "ghost", "danger-ghost"] as const;
  const sizes = ["xs", "small", "field", "default", "lg", "xl"] as const;

  let loading = false;
</script>

<button type="button" data-testid="load" on:click={() => (loading = true)}>
  Load
</button>

{#each kinds as kind}
  <div style="display: flex; flex-wrap: wrap; gap: 1rem; margin-top: 1rem">
    <Button {kind} {loading} icon={Save} iconPosition="start">
      Save draft
    </Button>
    <Button
      {kind}
      {loading}
      icon={Save}
      iconPosition="start"
      shortcut="mod+s"
      data-testid="{kind}-start"
    >
      Save draft
    </Button>
    <Button
      {kind}
      {loading}
      icon={Save}
      shortcut="mod+s"
      data-testid="{kind}-end"
    >
      Save draft
    </Button>
  </div>
{/each}

{#each sizes as size}
  <div style="display: flex; flex-wrap: wrap; gap: 1rem; margin-top: 1rem">
    {#each [false, true] as expressive}
      <Button
        {size}
        {expressive}
        {loading}
        iconPosition="start"
        shortcut="mod+s"
        data-testid="{size}-{expressive ? 'expressive' : 'start'}"
      >
        Save draft
        <Save slot="icon" />
      </Button>
    {/each}
  </div>
{/each}
