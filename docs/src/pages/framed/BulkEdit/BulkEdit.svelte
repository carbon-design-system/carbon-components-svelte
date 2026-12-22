<script>
  import {
    Button,
    Checkbox,
    DataTable,
    InlineNotification,
    Modal,
    NotificationActionButton,
    RadioButton,
    RadioButtonGroup,
    Stack,
    Text,
    Toolbar,
    ToolbarBatchActions,
    ToolbarContent,
    ToolbarSearch,
  } from "carbon-components-svelte";
  import { tick } from "svelte";

  const roles = [
    { id: "Viewer", detail: "Can see reports" },
    { id: "Editor", detail: "Can change reports" },
    { id: "Administrator", detail: "Can change reports and people" },
  ];

  /** The signed-in person. */
  const you = "p-1";

  let people = [
    { id: "p-1", name: "Ana Silva", role: "Administrator", twoStep: "On" },
    { id: "p-2", name: "Kofi Mensah", role: "Editor", twoStep: "On" },
    { id: "p-3", name: "Mei Chen", role: "Viewer", twoStep: "On" },
    { id: "p-4", name: "Lars Berg", role: "Viewer", twoStep: "Off" },
    { id: "p-5", name: "Priya Nair", role: "Editor", twoStep: "Off" },
    { id: "p-6", name: "Tom Okafor", role: "Viewer", twoStep: "On" },
    { id: "p-7", name: "Sara Haddad", role: "Viewer", twoStep: "Off" },
    { id: "p-8", name: "Yuki Mori", role: "Editor", twoStep: "Off" },
  ];
  let selectedRowIds = [];

  let open = false;
  let role;
  let submitted = false;
  let failed = false;
  let loadingStatus = "inactive";

  /** The last change, kept for Undo. */
  let done = null;
  let changeRoleButton = null;

  // DEMO ONLY: stands in for your request.
  let failNext = false;
  async function save() {
    await new Promise((resolve) => setTimeout(resolve, 800));
    if (!failNext) return;
    failNext = false;
    throw new Error("Request failed");
  }

  const count = (n) => `${n} ${n === 1 ? "person" : "people"}`;

  function listNames(list) {
    const names = list.slice(0, 3).map(({ name }) => name);
    const more = list.length - names.length;
    return more ? `${names.join(", ")} and ${more} more` : names.join(", ");
  }

  $: selected = people.filter(({ id }) => selectedRowIds.includes(id));
  $: others = role ? selected.filter((person) => person.role !== role) : [];
  $: same = role ? selected.length - others.length : 0;

  // Who can't take the role, by reason.
  $: self = others.filter(({ id }) => id === you);
  $: noTwoStep =
    role === "Administrator"
      ? others.filter(({ id, twoStep }) => id !== you && twoStep === "Off")
      : [];
  $: blocked = [...self, ...noTwoStep];
  $: ready = others.filter((person) => !blocked.includes(person));

  // One row per role people have now, however many are selected.
  $: preview = roles
    .map(({ id }) => ({
      id,
      from: id,
      to: role,
      count: ready.filter((person) => person.role === id).length,
    }))
    .filter((row) => row.count > 0);

  $: error = role
    ? ready.length === 0
      ? "Nobody you selected can change to this role"
      : ""
    : "Choose a role";

  function start() {
    role = undefined;
    submitted = false;
    failed = false;
    open = true;
  }

  async function submit() {
    submitted = true;
    if (error || loadingStatus === "active") return;
    failed = false;
    loadingStatus = "active";
    const ids = ready.map(({ id }) => id);
    try {
      await save();
      done = { role, count: ids.length, before: people };
      people = people.map((person) =>
        ids.includes(person.id) ? { ...person, role } : person,
      );
      open = false;
    } catch {
      failed = true;
    }
    loadingStatus = "inactive";
  }

  async function undo() {
    people = done.before;
    done = null;
    // The Undo button is gone, so send focus back to the action.
    await tick();
    changeRoleButton?.focus();
  }
</script>

<Stack gap={5}>
  {#if done}
    <InlineNotification
      lowContrast
      kind="success"
      title="{done.role} is the new role of {count(done.count)}."
      style="margin-block: 0; max-inline-size: none"
      on:close={() => (done = null)}
    >
      <NotificationActionButton slot="actions" on:click={undo}>
        Undo
      </NotificationActionButton>
    </InlineNotification>
  {/if}

  <DataTable
    title="People"
    batchSelection
    bind:selectedRowIds
    headers={[
      { key: "name", value: "Name" },
      { key: "role", value: "Role" },
      { key: "twoStep", value: "Two-step sign-in" },
    ]}
    rows={people}
  >
    <Toolbar>
      <ToolbarBatchActions
        formatTotalSelected={(total) => `${count(total)} selected`}
      >
        <Button bind:ref={changeRoleButton} on:click={start}>
          Change role
        </Button>
      </ToolbarBatchActions>
      <ToolbarContent>
        <ToolbarSearch persistent shouldFilterRows />
      </ToolbarContent>
    </Toolbar>
  </DataTable>

  <Checkbox
    bind:checked={failNext}
    labelText="Make the next request fail (for this demo)"
  />
</Stack>

<Modal
  bind:open
  size="sm"
  hasForm
  modalLabel="{count(selected.length)} selected"
  modalHeading="Change role"
  primaryButtonText={ready.length
    ? `Change role for ${count(ready.length)}`
    : "Change role"}
  primaryButtonLoadingDescription="Changing roles"
  secondaryButtonText="Cancel"
  {loadingStatus}
  on:click:button--secondary={() => (open = false)}
  on:submit={submit}
>
  <Stack gap={7}>
    {#if failed}
      <InlineNotification
        lowContrast
        hideCloseButton
        title="No roles were changed."
        subtitle="Try again in a minute."
        style="margin-block: 0; max-inline-size: none"
      />
    {/if}
    <RadioButtonGroup
      orientation="vertical"
      legendText="New role"
      bind:selected={role}
      invalid={submitted && error !== ""}
      invalidText={error}
    >
      {#each roles as { id, detail } (id)}
        <RadioButton value={id} labelText="{id}. {detail}" />
      {/each}
    </RadioButtonGroup>
    {#if preview.length || same}
      <Stack gap={5}>
        <Text type="heading-compact-01" tag="h3">What changes</Text>
        {#if preview.length}
          <DataTable
            size="short"
            aria-label="What changes"
            headers={[
              { key: "from", value: "Role now" },
              { key: "to", value: "New role" },
              { key: "count", value: "People", columnAlign: "end" },
            ]}
            rows={preview}
          />
        {/if}
        {#if same}
          <Text type="body-compact-01">
            {count(same)} already {same === 1 ? "has" : "have"} this role.
          </Text>
        {/if}
      </Stack>
    {/if}
    {#if blocked.length}
      <InlineNotification
        kind="warning"
        lowContrast
        hideCloseButton
        title="{count(blocked.length)} {blocked.length === 1
          ? 'keeps their'
          : 'keep their'} role."
        style="margin-block: 0; max-inline-size: none"
      >
        <svelte:fragment slot="subtitleChildren">
          {#if self.length}
            <div>You can't change your own role.</div>
          {/if}
          {#if noTwoStep.length}
            <div>
              Administrators need two-step sign-in: {listNames(noTwoStep)}.
            </div>
          {/if}
        </svelte:fragment>
      </InlineNotification>
    {/if}
  </Stack>
</Modal>
