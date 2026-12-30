<script>
  import { Breadcrumb, BreadcrumbItem } from "carbon-components-svelte";

  /**
   * @param {string} folder
   * @param {string[]} names
   */
  const list = (folder, names) =>
    names.map((name) => ({ id: name, text: name, href: `${folder}/${name}` }));

  const folders = list("#/payments", ["docs", "platform", "services"]);
  const services = list("#/payments/services", [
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
  ]);
</script>

<Breadcrumb noTrailingSlash labelText="Repository">
  <BreadcrumbItem href="#/payments">payments</BreadcrumbItem>
  <BreadcrumbItem href="#/payments/services" menu={folders}>
    services
  </BreadcrumbItem>
  <BreadcrumbItem
    href="#/payments/services/ledger-writer"
    menu={services}
    isCurrentPage
  >
    ledger-writer
  </BreadcrumbItem>
</Breadcrumb>
