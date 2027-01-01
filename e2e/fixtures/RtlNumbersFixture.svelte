<script lang="ts">
  import {
    Breadcrumb,
    BreadcrumbItem,
    CopyText,
    Dropdown,
    MultiSelect,
    Tag,
    TreeSelect,
  } from "carbon-components-svelte";
  import Add from "carbon-icons-svelte/lib/Add.svelte";

  document.documentElement.dir = "rtl";

  const texts = ["1 of 8 pods", "الملفات المفتوحة", "3 ملفات مفتوحة"];
  const long = "12 of 40 pods in the payments cluster are ready";
  // Of partner banks, after a Latin word.
  const values = [
    "Payments settled by partner banks",
    "API الخاصة بالمدفوعات لدى البنوك الشريكة",
  ];
  const types = ["default", "inline"] as const;
</script>

<div class="page">
  {#each texts as text (text)}
    <div class="row">
      <Tag>{text}</Tag>
      <Tag icon={Add} type="blue">{text}</Tag>
      <Tag filter>{text}</Tag>
      <Tag interactive>{text}</Tag>
      <Tag href="#tag">{text}</Tag>
      <CopyText>{text}</CopyText>
    </div>
    <Breadcrumb noTrailingSlash>
      <BreadcrumbItem href="#crumb" icon={Add}>{text}</BreadcrumbItem>
      <BreadcrumbItem menu={[{ id: "here", text }]} selectedId="here"
        >{text}</BreadcrumbItem
      >
      <BreadcrumbItem isCurrentPage>{text}</BreadcrumbItem>
    </Breadcrumb>
  {/each}
  <Breadcrumb noTrailingSlash data-testid="slot-icon">
    <BreadcrumbItem href="#crumb">Plain text</BreadcrumbItem>
    <BreadcrumbItem href="#crumb"><Add /> Slot icon</BreadcrumbItem>
  </Breadcrumb>
  <div class="row" data-testid="long">
    <Tag maxWidth="160px">{long}</Tag>
    <Tag interactive maxWidth="160px">{long}</Tag>
  </div>
  <p class="narrow"><CopyText>{long}</CopyText></p>
  <div class="fields" data-testid="fields">
    {#each values as text (text)}
      {@const items = [
        { id: "a", text },
        { id: "b", text: "B" },
      ]}
      {@const nodes = [{ id: "top", text: "Top", nodes: items }]}
      {#each types as type (type)}
        <Dropdown {type} labelText="Name" {items} selectedId="a" />
        <MultiSelect {type} labelText="Name" label={text} {items} />
        <TreeSelect {type} labelText="Name" {nodes} selectedId="a" />
        <TreeSelect
          {type}
          labelText="Name"
          layout="columns"
          {nodes}
          selectedId="a"
        />
      {/each}
      <MultiSelect
        labelText="Name"
        {items}
        selectedIds={["a", "b"]}
        selectionDisplay="names"
      />
    {/each}
  </div>
</div>

<style>
  .page {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  .row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }

  .fields {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 8px;
    inline-size: 200px;
  }

  .narrow {
    inline-size: 180px;
  }
</style>
