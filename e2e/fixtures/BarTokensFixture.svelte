<script lang="ts">
  import {
    ActionSet,
    Button,
    Card,
    CardAction,
    CardBody,
    CardFooter,
    CardHeader,
    CardTitle,
    DataTable,
    InterstitialScreen,
    InterstitialScreenBody,
    InterstitialScreenFooter,
    InterstitialScreenView,
    MenuButton,
    MenuItem,
    Modal,
    SidePanel,
    Tearsheet,
    TextInput,
    Toolbar,
    ToolbarContent,
    ToolbarSearch,
  } from "carbon-components-svelte";
  import Add from "carbon-icons-svelte/lib/Add.svelte";
  import Settings from "carbon-icons-svelte/lib/Settings.svelte";

  // `?open=modal`, `three`, `panel`, `condensed`, `tearsheet`, `narrow` or
  // `screen` opens one of them over the page.
  const shown = new URLSearchParams(location.search).get("open");

  const headers = [
    { key: "payee", value: "Payee" },
    { key: "amount", value: "Amount" },
  ] as const;
  const rows = [
    { id: "a", payee: "Harbor Print Co.", amount: "$1,240.00" },
    { id: "b", payee: "Northside Couriers", amount: "$386.50" },
  ];
</script>

<div class="page">
  <ActionSet size="md" data-testid="double">
    <Button kind="secondary">Cancel</Button>
    <Button>Send</Button>
  </ActionSet>
  <ActionSet size="lg" data-testid="triple">
    <Button kind="ghost">Discard</Button>
    <Button kind="secondary">Save draft</Button>
    <Button>Send</Button>
  </ActionSet>
  <ActionSet size="xl" data-testid="quarters">
    <Button kind="ghost">Discard</Button>
    <Button kind="secondary">Save draft</Button>
    <Button>Send</Button>
  </ActionSet>
  <ActionSet size="sm" data-testid="stacked">
    <Button>Send</Button>
    <Button kind="secondary">Cancel</Button>
  </ActionSet>
  <Card data-testid="card">
    <CardHeader><CardTitle>Invoice 2041</CardTitle></CardHeader>
    <CardBody>Due to Harbor Print Co. on March 14.</CardBody>
    <CardFooter>
      <CardAction><Button kind="secondary">Edit</Button></CardAction>
      <CardAction><Button>Pay</Button></CardAction>
    </CardFooter>
  </Card>
  {#each [undefined, "sm", "xs"] as const as size (size)}
    <DataTable {headers} {rows}>
      <Toolbar {size} data-testid="toolbar-{size ?? 'lg'}">
        <ToolbarContent>
          <ToolbarSearch />
          <Button kind="ghost" icon={Settings} iconDescription="Settings" />
          <MenuButton kind="tertiary" labelText="Export">
            <MenuItem labelText="As CSV" />
          </MenuButton>
          <Button icon={Add}>Add</Button>
        </ToolbarContent>
      </Toolbar>
    </DataTable>
  {/each}
</div>

{#if shown === "modal" || shown === "three"}
  <Modal
    open
    size="sm"
    modalHeading="Send payment"
    primaryButtonText="Send"
    secondaryButtonText={shown === "modal" ? "Cancel" : undefined}
    secondaryButtons={shown === "three"
      ? [{ text: "Save draft" }, { text: "Cancel" }]
      : undefined}
  >
    <p>Harbor Print Co. gets $1,240.00 on March 14.</p>
  </Modal>
{:else if shown === "panel" || shown === "condensed"}
  <SidePanel
    open
    titleText="Edit payee"
    condensedActions={shown === "condensed"}
  >
    <TextInput labelText="Name" value="Harbor Print Co." />
    <svelte:fragment slot="actions">
      <Button kind="secondary">Cancel</Button>
      <Button>Save</Button>
    </svelte:fragment>
  </SidePanel>
{:else if shown === "tearsheet" || shown === "narrow"}
  <Tearsheet
    open
    size={shown === "narrow" ? "narrow" : "wide"}
    titleText="New payee"
  >
    <TextInput labelText="Name" />
    <svelte:fragment slot="actions">
      <Button kind="ghost">Cancel</Button>
      <Button kind="secondary">Back</Button>
      <Button>Next</Button>
    </svelte:fragment>
  </Tearsheet>
{:else if shown === "screen"}
  <InterstitialScreen open isFullScreen>
    <InterstitialScreenBody>
      <InterstitialScreenView stepTitle="Payee">
        <p>Add the first company you pay.</p>
      </InterstitialScreenView>
      <InterstitialScreenView stepTitle="Bank">
        <p>Link the account that payments leave from.</p>
      </InterstitialScreenView>
    </InterstitialScreenBody>
    <InterstitialScreenFooter />
  </InterstitialScreen>
{/if}

<style>
  :global(:root) {
    --ccs-button-align: center;
    --ccs-button-end: 1rem;
    --ccs-button-icon-position: static;
    --ccs-button-gap: 0.5rem;
    --ccs-radius-control: 0.375rem;
    --ccs-radius-container: 0.75rem;
    --ccs-footer-inset: 1rem;
    --ccs-footer-gap: 0.5rem;
    --ccs-footer-height: 2.5rem;
    --ccs-footer-ghost: 0 0 auto;
    --ccs-toolbar-inset: 0.25rem;
  }

  .page {
    display: grid;
    gap: 2rem;
  }
</style>
