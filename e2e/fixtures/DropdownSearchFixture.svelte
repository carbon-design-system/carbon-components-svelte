<script lang="ts">
  import {
    Dropdown,
    FluidForm,
    matchWords,
    Modal,
    TextInput,
  } from "carbon-components-svelte";

  const params = new URLSearchParams(location.search);
  const variant = params.get("variant") ?? "default";

  const contract = "With a contract";
  const request = "On request";
  const suppliers = [
    {
      id: "norvik",
      text: "Norvik Fasteners AS",
      description: "Bergen, until Dec 2027",
      group: contract,
    },
    {
      id: "kessler",
      text: "Kessler Dichtungen",
      description: "Bremen, until Jun 2027",
      group: contract,
    },
    {
      id: "ostsee",
      text: "Ostsee Guss",
      description: "Rostock, until Mar 2028",
      group: contract,
    },
    {
      id: "halden",
      text: "Halden Stål",
      description: "Halden",
      group: request,
    },
    {
      id: "hansa",
      text: "Hansa Rohrbau",
      description: "Lübeck",
      group: request,
    },
    {
      id: "lindqvist",
      text: "Lindqvist Hydraulik",
      description: "Malmö",
      group: request,
    },
    {
      id: "vantaa",
      text: "Vantaa Bearings Oy",
      description: "Vantaa",
      group: request,
    },
    {
      id: "weserflug",
      text: "Weserflug Kabel",
      description: "Bremen",
      group: request,
    },
  ];
  const bolts = Array.from({ length: 400 }, (_, i) => ({
    id: `bolt-${i}`,
    text: `Bolt M${6 + (i % 8) * 2} × ${20 + 5 * Math.floor(i / 8)}`,
  }));

  let selectedId = variant === "bolts" ? "bolt-20" : "norvik";
  const field = {
    labelText: variant === "bolts" ? "Bolt" : "Supplier",
    searchLabelText: variant === "bolts" ? "Find a bolt" : "Find a supplier",
    items: variant === "bolts" ? bolts : suppliers,
    search: matchWords,
    size: (params.get("size") ?? undefined) as "sm" | "lg" | "xl" | undefined,
    fullScreen: params.has("full"),
    open: params.has("open"),
    transition: params.has("transition"),
  };

  document.documentElement.dir = params.has("rtl") ? "rtl" : "ltr";
</script>

{#if variant === "modal"}
  <Modal
    open
    modalHeading="Order a part"
    primaryButtonText="Order"
    secondaryButtonText="Cancel"
  >
    <Dropdown {...field} bind:selectedId />
  </Modal>
{:else if variant === "fluid"}
  <FluidForm style="max-width: 21rem">
    <Dropdown {...field} bind:selectedId />
    <TextInput labelText="Part number" value="KD-4471" />
  </FluidForm>
{:else if variant === "clipped"}
  <div style="max-width: 23rem; height: 9rem; padding: 1rem; overflow: hidden">
    <Dropdown {...field} bind:selectedId />
  </div>
{:else}
  <div
    style:padding="1rem"
    style:max-width="23rem"
    style:margin-top={variant === "up" ? "calc(100vh - 7rem)" : undefined}
  >
    <Dropdown
      {...field}
      type={variant === "inline" ? "inline" : "default"}
      portalMenu={params.has("portal") || undefined}
      bind:selectedId
      on:select={() => document.body.setAttribute("data-selected", selectedId)}
    />
    {#if variant === "default"}
      <br />
      <TextInput labelText="Part number" value="KD-4471" />
    {/if}
  </div>
{/if}
