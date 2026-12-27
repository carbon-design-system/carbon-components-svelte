<script lang="ts">
  import Breadcrumb from "carbon-components-svelte/Breadcrumb/Breadcrumb.svelte";
  import BreadcrumbItem from "carbon-components-svelte/Breadcrumb/BreadcrumbItem.svelte";

  export let overflow: "wrap" | "menu" = "menu";
  export let skeleton = false;
  /** Label and link of the second item. */
  export let second = { text: "Level 1", href: "/a" };
</script>

<Breadcrumb {overflow} {skeleton}>
  <BreadcrumbItem href="/">Home</BreadcrumbItem>
  <BreadcrumbItem href={second.href}>{second.text}</BreadcrumbItem>
  <BreadcrumbItem href="/a/b" aria-current="location">Level 2</BreadcrumbItem>
  <BreadcrumbItem href="/a/b/c">Level 3</BreadcrumbItem>
  <BreadcrumbItem href="/a/b/c/d" isCurrentPage>Current</BreadcrumbItem>
</Breadcrumb>
