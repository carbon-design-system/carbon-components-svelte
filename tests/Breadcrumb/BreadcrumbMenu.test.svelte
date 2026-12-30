<script lang="ts">
  import Breadcrumb from "carbon-components-svelte/Breadcrumb/Breadcrumb.svelte";
  import BreadcrumbItem from "carbon-components-svelte/Breadcrumb/BreadcrumbItem.svelte";
  import type { ComponentEvents, ComponentProps } from "svelte";

  type Item = ComponentProps<BreadcrumbItem>;

  export let href: Item["href"] = "#/services";
  export let menu: Item["menu"] = [
    { id: "docs", text: "docs", href: "#/docs" },
    { id: "platform", text: "platform", href: "#/platform" },
    { id: "services", text: "services", href: "#/services" },
  ];
  export let selectedId: Item["selectedId"] = undefined;
  export let menuText: Item["menuText"] = undefined;
  export let text = "services";
  export let onselect: (
    event: ComponentEvents<BreadcrumbItem>["select"],
  ) => void = () => {};
</script>

<Breadcrumb>
  <BreadcrumbItem href="#/">payments</BreadcrumbItem>
  <BreadcrumbItem
    {href}
    {menu}
    {selectedId}
    {menuText}
    isCurrentPage
    on:select={onselect}>{text}</BreadcrumbItem
  >
</Breadcrumb>
