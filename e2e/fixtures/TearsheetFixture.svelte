<script>
  import {
    Button,
    ComboBox,
    DataTable,
    DatePicker,
    DatePickerInput,
    Dropdown,
    Modal,
    OverflowMenu,
    OverflowMenuItem,
    Portal,
    Stack,
    Tearsheet,
    TextInput,
  } from "carbon-components-svelte";

  // `?size=narrow`, `?passive` (no actions), `?long` (scrolling body),
  // `?closed`, `?modal` (a Modal inside the tearsheet), `?pagemodal` (a
  // Modal before the tearsheet in the document, opened from it) and
  // `?inmodal` (a Tearsheet inside a Modal, rendered through a Portal;
  // with `?finish`, the Modal starts closed and the Tearsheet's Done
  // closes both), `?flush` (a table that fills the body) and
  // `?flush=text` (a body without padding that gets longer).
  const params = new URLSearchParams(location.search);
  const size = params.get("size") === "narrow" ? "narrow" : "wide";
  const passive = params.has("passive");
  const long = params.has("long");
  const withModal = params.has("modal");
  const withPageModal = params.has("pagemodal");
  const inModal = params.has("inmodal");
  const finish = params.has("finish");
  const flush = params.get("flush");
  let lines = 1;

  let open = !params.has("closed") && !inModal;
  let modalOpen = false;
  let pageModalOpen = false;
  let outerModalOpen = inModal && !finish;
  let closeTriggers = [];

  const items = [
    { id: "0", text: "PostgreSQL" },
    { id: "1", text: "Snowflake" },
    { id: "2", text: "BigQuery" },
  ];
</script>

<button type="button" data-testid="open" on:click={() => (open = true)}>
  Open tearsheet
</button>
<p data-testid="close-triggers">{closeTriggers.join(",")}</p>
<p>Integrations</p>

{#if withPageModal}
  <Modal
    bind:open={pageModalOpen}
    size="xs"
    modalHeading="Discard changes?"
    primaryButtonText="Discard"
    secondaryButtonText="Keep editing"
    on:click:button--secondary={() => (pageModalOpen = false)}
  >
    <p>Unsaved mappings are lost.</p>
  </Modal>
{/if}

{#if passive}
  <!-- An empty \`actions\` slot still makes a tearsheet transactional, so a
       passive one leaves the slot out. -->
  <Tearsheet
    bind:open
    {size}
    titleText="Create integration"
    descriptionText="Connect a data source and map its fields."
    on:close={(event) =>
      (closeTriggers = [...closeTriggers, event.detail.trigger])}
  >
    <TextInput labelText="Connection name" />
  </Tearsheet>
{:else if flush !== null}
  <Tearsheet bind:open {size} flush titleText="Choose servers">
    {#if flush === "text"}
      <div>
        <Button on:click={() => (lines = 80)}>More</Button>
        {#each Array.from({ length: lines }, (_, index) => index) as index (index)}
          <p>Line {index + 1}</p>
        {/each}
      </div>
    {:else}
      <DataTable
        fill
        stickyHeader
        virtualize
        headers={[
          { key: "name", value: "Name" },
          { key: "city", value: "City" },
        ]}
        rows={Array.from({ length: 400 }, (_, index) => ({
          id: index,
          name: `Server ${index + 1}`,
          city: "Sydney",
        }))}
      />
    {/if}
    <svelte:fragment slot="actions">
      <Button kind="secondary" on:click={() => (open = false)}>Cancel</Button>
      <Button>Add</Button>
    </svelte:fragment>
  </Tearsheet>
{:else if !inModal}
  <Tearsheet
    bind:open
    {size}
    titleText="Create integration"
    labelText="Step 2 of 4"
    descriptionText="Connect a data source and map its fields."
    on:close={(event) =>
      (closeTriggers = [...closeTriggers, event.detail.trigger])}
  >
    <svelte:fragment slot="headerActions">
      <Button kind="ghost" size="small">Preview</Button>
    </svelte:fragment>
    <Stack gap={5}>
      <TextInput labelText="Connection name" data-modal-primary-focus />
      <Dropdown
        labelText="Source"
        selectedId="0"
        {items}
        data-testid="dropdown"
      />
      <ComboBox labelText="Target" placeholder="Choose a target" {items} />
      <DatePicker datePickerType="single">
        <DatePickerInput labelText="Start date" placeholder="mm/dd/yyyy" />
      </DatePicker>
      <OverflowMenu aria-label="More options" data-testid="overflow">
        <OverflowMenuItem text="Rename" />
        <OverflowMenuItem text="Duplicate" />
      </OverflowMenu>
      {#if withPageModal}
        <Button on:click={() => (pageModalOpen = true)}>Discard changes</Button>
      {/if}
      {#if withModal}
        <Button on:click={() => (modalOpen = true)}>Discard changes</Button>
        <Modal
          bind:open={modalOpen}
          size="xs"
          modalHeading="Discard changes?"
          primaryButtonText="Discard"
          secondaryButtonText="Keep editing"
          on:click:button--secondary={() => (modalOpen = false)}
        >
          <p>Unsaved mappings are lost.</p>
        </Modal>
      {/if}
      {#if long}
        {#each Array.from({ length: 24 }, (_, index) => index) as index (index)}
          <TextInput labelText="Field mapping {index + 1}" />
        {/each}
      {/if}
    </Stack>
    <svelte:fragment slot="actions">
      <Button kind="secondary" on:click={() => (open = false)}>Cancel</Button>
      <Button>Next</Button>
    </svelte:fragment>
  </Tearsheet>
{/if}

{#if inModal}
  {#if finish}
    <Button data-testid="open-outer" on:click={() => (outerModalOpen = true)}>
      Add a source
    </Button>
  {/if}
  <Modal bind:open={outerModalOpen} modalHeading="Add a source" passiveModal>
    <Button data-testid="open-inner" on:click={() => (open = true)}>
      Configure in a tearsheet
    </Button>
    <Portal>
      <Tearsheet bind:open titleText="Configure source" size="narrow">
        <TextInput labelText="Host" />
        <svelte:fragment slot="actions">
          <Button
            on:click={() => {
              open = false;
              outerModalOpen = false;
            }}
          >
            Done
          </Button>
        </svelte:fragment>
      </Tearsheet>
    </Portal>
  </Modal>
{/if}
