<script lang="ts">
  import {
    Button,
    Dropdown,
    Link,
    matchWords,
    Modal,
    TextInput,
  } from "carbon-components-svelte";
  import Add from "carbon-icons-svelte/lib/Add.svelte";
  import Branch from "carbon-icons-svelte/lib/Branch.svelte";
  import TagIcon from "carbon-icons-svelte/lib/Tag.svelte";

  const params = new URLSearchParams(location.search);
  const variant = params.get("variant") ?? "default";

  const branches = [
    "main",
    "mei/pgpool",
    "mei/export-limit",
    "amara/certificates",
    "jonas/fees-2027",
    "kofi/v44-returns",
    "kofi/retry-window",
    "release/3.14",
  ].map((text) => ({ id: text, text, icon: Branch }));
  const versions = ["3.15.0", "3.14.2", "3.14.1", "3.13.0"].map((text) => ({
    id: text,
    text,
    icon: TagIcon,
  }));

  let open = params.has("open");
  let branch = "main";
  let version = "3.14.2";
  const field = {
    labelText: "Branch",
    searchLabelText: "Find a branch",
    items: branches,
    search: params.has("search") ? matchWords : undefined,
    fullScreen: params.has("full"),
    portalMenu: params.has("portal") || undefined,
    showIcon: true,
  };

  function addBranch() {
    open = false;
    document.body.setAttribute("data-action", "new-branch");
  }

  document.documentElement.dir = params.has("rtl") ? "rtl" : "ltr";
</script>

{#if variant === "modal"}
  <Modal
    open
    modalHeading="Deploy"
    primaryButtonText="Deploy"
    secondaryButtonText="Cancel"
  >
    <Dropdown {...field} bind:open bind:selectedId={branch}>
      <Button slot="footer" kind="ghost" size="small" on:click={addBranch}>
        New branch
      </Button>
    </Dropdown>
  </Modal>
{:else if variant === "fields"}
  <div
    style:display="grid"
    style:gap="1rem"
    style:max-width="21rem"
    style:padding="1rem"
  >
    <Dropdown {...field} selectedId="main" />
    <Dropdown {...field} selectedId="main" size="sm" clearable />
    <Dropdown {...field} selectedId="main" disabled />
    <Dropdown {...field} selectedId="main" fluid />
    <Dropdown
      {...field}
      labelText="Version"
      type="inline"
      items={versions}
      selectedId="3.14.2"
    />
  </div>
{:else}
  <div
    style:display="grid"
    style:gap="1rem"
    style:max-width="23rem"
    style:padding="1rem"
    style:margin-top={variant === "up" ? "calc(100vh - 7rem)" : undefined}
  >
    {#if variant === "version"}
      <Dropdown
        {...field}
        labelText="Version"
        items={versions}
        bind:open
        bind:selectedId={version}
      >
        <svelte:fragment slot="footer">
          <Button kind="ghost" size="small">All 41 versions</Button>
          <Link href="#notes">Release notes</Link>
        </svelte:fragment>
      </Dropdown>
    {:else}
      <Dropdown {...field} bind:open bind:selectedId={branch}>
        <Button
          slot="footer"
          kind="ghost"
          size="small"
          icon={Add}
          on:click={addBranch}
        >
          New branch
        </Button>
      </Dropdown>
    {/if}
    {#if variant !== "up"}
      <TextInput labelText="Commit" value="287753c79b" />
    {/if}
  </div>
{/if}
