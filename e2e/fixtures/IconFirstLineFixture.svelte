<script lang="ts">
  import {
    IconIndicator,
    InlineLoading,
    Link,
    SavingStatus,
    ShapeIndicator,
    Tooltip,
  } from "carbon-components-svelte";
  import Launch from "carbon-icons-svelte/lib/Launch.svelte";

  const texts = {
    wrapped: "Failed at 14:08. The certificate expired on Dec 21.",
    short: "Failed at 14:08",
  };
</script>

{#each Object.entries(texts) as [id, text] (id)}
  <div
    data-testid={id}
    style="display: grid; gap: 1rem; inline-size: 14rem; margin: 1rem"
  >
    <IconIndicator kind="failed" label={text} />
    <IconIndicator kind="failed" size={20} label={text} />
    <ShapeIndicator kind="failed" label={text} />
    <ShapeIndicator kind="failed" textSize={14} label={text} />
    <InlineLoading status="error" description={text} />
    <InlineLoading size="sm" status="error" description={text} />
    <SavingStatus status="error" errorText={text} />
    <SavingStatus size="sm" status="error" errorText={text} />
    <div><Link href="#text" size="sm" icon={Launch}>{text}</Link></div>
    <div><Link href="#text" icon={Launch}>{text}</Link></div>
    <div><Link href="#text" size="lg" icon={Launch}>{text}</Link></div>
    <Tooltip triggerText={text}>Renew it in Security.</Tooltip>
  </div>
{/each}
