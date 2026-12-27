<script lang="ts">
  import { Button, Popconfirm } from "carbon-components-svelte";
  import TrashCan from "carbon-icons-svelte/lib/TrashCan.svelte";

  let attempts = 0;

  const wait = (ms: number) =>
    new Promise((resolve) => setTimeout(resolve, ms));
  const flaky = async () => {
    attempts += 1;
    await wait(150);
    if (attempts === 1) throw new Error("Server said no");
  };
</script>

<div style="padding: 4rem; display: grid; gap: 3rem; justify-items: start">
  <Popconfirm
    data-testid="basic"
    title="Delete this row?"
    description="You can't undo this."
    confirmText="Delete"
  >
    <Button
      data-testid="basic-trigger"
      kind="danger-ghost"
      size="small"
      iconDescription="Delete row"
      icon={TrashCan}
      iconOnly
    />
  </Popconfirm>

  <Popconfirm
    title="Delete the project?"
    confirmText="Delete"
    confirm={flaky}
    errorText={(error) =>
      `Couldn't delete: ${error instanceof Error ? error.message : error}`}
    data-testid="async-fail"
  >
    <Button data-testid="async-fail-trigger" kind="danger" size="small">
      Delete (fails once)
    </Button>
  </Popconfirm>
</div>
