<script>
  import { Popconfirm, Stack, Tag } from "carbon-components-svelte";
  import { tick } from "svelte";

  let environments = ["production", "staging", "qa-eu", "sandbox"];
  let tags = {};

  async function remove(environment) {
    const index = environments.indexOf(environment);
    environments = environments.filter((e) => e !== environment);
    await tick();
    // The focused tag is gone: move to the next one, or the previous one.
    const next = environments[index] ?? environments[index - 1];
    if (next) tags[next]?.focus();
  }
</script>

<Stack orientation="horizontal" gap={3}>
  {#each environments as environment (environment)}
    <Popconfirm
      title="Remove {environment}?"
      description="The service stops deploying there."
      confirmText="Remove"
      kind="warning"
      direction="top"
      on:confirm={() => remove(environment)}
    >
      <Tag bind:ref={tags[environment]} type="blue" interactive>
        {environment}
      </Tag>
    </Popconfirm>
  {/each}
</Stack>
