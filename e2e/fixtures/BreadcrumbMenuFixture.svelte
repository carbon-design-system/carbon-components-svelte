<script lang="ts">
  import { Breadcrumb, BreadcrumbItem } from "carbon-components-svelte";

  const params = new URLSearchParams(location.search);
  if (params.has("rtl")) document.documentElement.dir = "rtl";

  const link = (folder: string) => (text: string) => ({
    id: text,
    text,
    href: `#/${folder}/${text}`,
  });
  const folders = ["docs", "platform", "services"].map(link("payments"));
  const services = [
    "access-log",
    "archive-mover",
    "balance-api",
    "balance-check",
    "bank-directory",
    "fee-calculator",
    "ledger-writer",
    "notifier",
    "payout",
    "reconciler",
  ].map(link("payments/services"));
  const path = [
    { text: "services", beside: ["docs", "platform", "services"] },
    { text: "ledger-writer", beside: ["ledger-writer", "notifier"] },
    { text: "internal", beside: ["cmd", "internal"] },
    { text: "writer", beside: ["reader", "writer"] },
    {
      text: "pool.go",
      beside: ["batch.go", "commit.go", "commit_test.go", "pool.go"],
    },
  ];
  let file = "pool.go";
</script>

<div class="page">
  <Breadcrumb noTrailingSlash orientation="horizontal" labelText="Repository">
    <BreadcrumbItem href="#/payments">payments</BreadcrumbItem>
    <BreadcrumbItem href="#/payments/services" menu={folders}
      >services</BreadcrumbItem
    >
    <BreadcrumbItem
      href="#/payments/services/ledger-writer"
      menu={services}
      isCurrentPage>ledger-writer</BreadcrumbItem
    >
  </Breadcrumb>

  <Breadcrumb
    size="sm"
    noTrailingSlash
    orientation="horizontal"
    labelText="Open file"
  >
    {#each path as { text, beside }, i (text)}
      <BreadcrumbItem
        menu={beside.map((name) => ({ id: name, text: name }))}
        selectedId={i === 4 ? file : text}
        isCurrentPage={i === 4}
        on:select={({ detail }) => {
          if (i === 4) file = detail.selectedId;
        }}>{i === 4 ? file : text}</BreadcrumbItem
      >
    {/each}
  </Breadcrumb>

  <div class="narrow">
    <Breadcrumb noTrailingSlash overflow="menu" labelText="Narrow">
      <BreadcrumbItem href="#/payments">payments</BreadcrumbItem>
      <BreadcrumbItem href="#/payments/services" menu={folders}
        >services</BreadcrumbItem
      >
      <BreadcrumbItem href="#/payments/services/ledger-writer" menu={services}
        >ledger-writer</BreadcrumbItem
      >
      <BreadcrumbItem href="#/writer" isCurrentPage menu={[]}
        >writer</BreadcrumbItem
      >
    </Breadcrumb>
  </div>
</div>

<style>
  .page {
    display: grid;
    gap: 1.5rem;
    padding-block-end: 16rem;
  }

  .narrow {
    max-inline-size: 16rem;
  }
</style>
