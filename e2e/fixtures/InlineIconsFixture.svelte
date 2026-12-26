<script lang="ts">
  import AILabel from "carbon-components-svelte/AILabel/AILabel.svelte";
  import Card from "carbon-components-svelte/Card/Card.svelte";
  import CardHeader from "carbon-components-svelte/Card/CardHeader.svelte";
  import CardTitle from "carbon-components-svelte/Card/CardTitle.svelte";
  import ConfirmModal from "carbon-components-svelte/ConfirmModal/ConfirmModal.svelte";
  import Kbd from "carbon-components-svelte/Kbd/Kbd.svelte";
  import Launch from "carbon-icons-svelte/lib/Launch.svelte";
</script>

<main>
  {#each ["default", "sm"] as const as size}
    <p data-testid="kbd-line-{size}">
      Press <Kbd {size} apple shortcut="mod+k" />, <Kbd
        {size}
        apple
        shortcut="/"
      />
      or <Kbd {size} apple shortcut="escape" />.
    </p>
  {/each}
  <p data-testid="kbd-line-soft">
    Press <Kbd variant="soft" apple shortcut="mod+k" />, <Kbd
      variant="soft"
      apple
      shortcut="/"
    />
    or <Kbd variant="soft">Fn</Kbd>.
  </p>
  <p data-testid="kbd-layer" style="background-color: var(--cds-layer)">
    Press <Kbd variant="soft" shortcut="mod+k" /> to search.
  </p>
  <p data-testid="kbd">Press <Kbd shortcut="mod+k" /> to search.</p>
  <p data-testid="kbd-sm">
    Press <Kbd size="sm" shortcut="mod+k" /> to search.
  </p>
  <p data-testid="kbd-muted">
    Press <Kbd variant="muted" shortcut="mod+k" /> to search.
  </p>
  {#each ["mini", "2xs", "xs"] as const as size}
    <p data-testid="ai-label-{size}">
      Summary by <AILabel {size} /> from your notes.
    </p>
  {/each}
  <p data-testid="ai-label-inline">
    Summary by <AILabel variant="inline" size="lg" /> from your notes.
  </p>
  {#each ["productive", "expressive"] as const as density}
    <Card data-testid="card-{density}" {density}>
      <CardHeader>
        <CardTitle>Quarterly report<Launch slot="titleEnd" /></CardTitle>
      </CardHeader>
    </Card>
  {/each}
  <ConfirmModal open kind="warning" title="Delete Postgres 14" />
</main>
