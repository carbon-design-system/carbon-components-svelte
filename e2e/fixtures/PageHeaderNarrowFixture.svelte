<script lang="ts">
  import { Button, ButtonSet, PageHeader } from "carbon-components-svelte";
</script>

<div data-testid="actions" style="max-width: 320px">
  <PageHeader title="Budget 2026" subtitle="Thousands of US dollars">
    <ButtonSet slot="actions">
      <Button kind="secondary">Edit Q4 forecast</Button>
      <Button>Send for approval</Button>
    </ButtonSet>
  </PageHeader>
</div>

<div data-testid="long-word" style="max-width: 320px">
  <PageHeader title="Zugriffsberechtigungsanfragen" />
</div>
