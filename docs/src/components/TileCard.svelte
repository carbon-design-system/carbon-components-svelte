<script lang="ts">
  export let href: string;
  export let title = "";
  export let subtitle = "";
  export let borderRight = false;
  export let borderBottom = false;

  import { AspectRatio, ClickableTile, Stack } from "carbon-components-svelte";
  import Launch from "carbon-icons-svelte/lib/Launch.svelte";
  import LogoGithub from "carbon-icons-svelte/lib/LogoGithub.svelte";
</script>

<div class="card-wrapper" class:borderRight class:borderBottom>
  <AspectRatio>
    <ClickableTile {href} {...$$restProps} style="height: 100%;">
      <div class="card">
        <Stack gap={1}>
          <h5 class="title">{title}</h5>
          <div class="subtitle">{subtitle}</div>
        </Stack>
        <div class="card-footer">
          <LogoGithub size={32} style="fill: var(--cds-icon-primary)" />
          <Launch size={20} style="fill: var(--cds-icon-primary)" />
        </div>
      </div>
    </ClickableTile>
  </AspectRatio>
</div>

<style>
  .card-wrapper {
    border-right: 1px solid transparent;
    border-bottom: 1px solid transparent;
  }

  .borderRight {
    border-right: 1px solid var(--cds-border-subtle-01);
  }

  .borderBottom {
    border-bottom: 1px solid var(--cds-border-subtle-01);
  }

  .card {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    height: 100%;
  }

  .card-footer {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
  }

  .title {
    margin-top: calc(-1 * var(--cds-spacing-02));
  }

  .subtitle {
    color: var(--cds-text-secondary);
  }

  @media (max-width: 41.98rem) {
    .card-wrapper,
    .borderRight {
      border-right: 0;
      border-bottom: 1px solid var(--cds-border-subtle-01);
    }
  }
</style>
