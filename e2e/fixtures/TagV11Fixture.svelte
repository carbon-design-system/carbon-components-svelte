<script lang="ts">
  import {
    OperationalTag,
    SelectableTag,
    Tag,
    TagInput,
    TagSet,
    TagSkeleton,
  } from "carbon-components-svelte";
  import IbmCloud from "carbon-icons-svelte/lib/IbmCloud.svelte";

  const long =
    "status:active AND region:us-south AND service:cloud-object-storage";
  const regions = ["us-south", "us-east", "eu-de", "eu-gb", "jp-tok"];
</script>

<div data-testid="long">
  <Tag data-testid="long-static" type="blue">{long}</Tag>
  <Tag data-testid="long-filter" filter>{long}</Tag>
  <Tag data-testid="long-interactive" interactive>{long}</Tag>
  <OperationalTag data-testid="long-operational">{long}</OperationalTag>
  <SelectableTag data-testid="long-selectable">{long}</SelectableTag>
  <Tag data-testid="long-fit" maxWidth="100%">{long}</Tag>
</div>

<div data-testid="states">
  <Tag data-testid="interactive" interactive type="blue">Machine learning</Tag>
  <OperationalTag data-testid="operational" type="red"
    >3 policies</OperationalTag
  >
  <OperationalTag data-testid="operational-disabled" type="red" disabled>
    3 policies
  </OperationalTag>
  <SelectableTag data-testid="selectable">Compliant</SelectableTag>
  <SelectableTag data-testid="selectable-disabled" disabled>
    Compliant
  </SelectableTag>
  <Tag data-testid="icon" icon={IbmCloud}>IBM Cloud</Tag>
  <Tag data-testid="icon-lg" icon={IbmCloud} size="lg">IBM Cloud</Tag>
  <Tag data-testid="plain">IBM Cloud</Tag>
  <Tag data-testid="filter" filter>us-south</Tag>
</div>

<div data-testid="set-container" style="width: 360px">
  <TagSet>
    {#each regions as region (region)}
      <Tag filter value={region}>{region}: {long}</Tag>
    {/each}
  </TagSet>
</div>

<div data-testid="margins">
  {#each ["sm", "default", "lg"] as const as size (size)}
    <Tag {size}>Static</Tag>
    <Tag {size} filter>Filter</Tag>
    <Tag {size} interactive>Interactive</Tag>
    <Tag {size} href="#tag">Link</Tag>
    <Tag {size} inline>Inline</Tag>
    <OperationalTag {size}>Operational</OperationalTag>
    <SelectableTag {size}>Selectable</SelectableTag>
    <TagSkeleton {size} />
  {/each}
</div>

<div data-testid="short-set" style="width: 480px">
  <TagSet>
    {#each regions as region (region)}
      <Tag filter value={region}>{region}</Tag>
    {/each}
  </TagSet>
</div>

<div data-testid="tag-input" style="width: 480px">
  <TagInput labelText="Regions" value={regions} />
</div>

<div data-testid="narrow" style="width: 160px">
  <Tag data-testid="narrow-static">{long}</Tag>
  <Tag data-testid="narrow-filter" filter>{long}</Tag>
  <Tag data-testid="narrow-interactive" interactive>{long}</Tag>
  <OperationalTag data-testid="narrow-operational">{long}</OperationalTag>
  <SelectableTag data-testid="narrow-selectable">{long}</SelectableTag>
</div>

<div>
  <div data-testid="shrink-wrapped" style="display: inline-block">
    <Tag>{long}</Tag>
  </div>
</div>

<div data-testid="shrink-boxes">
  <table class="shrink-table">
    <tbody>
      <tr>
        <td data-testid="shrink-cell-static"><Tag>{long}</Tag></td>
      </tr>
      <tr>
        <td data-testid="shrink-cell-filter"><Tag filter>{long}</Tag></td>
      </tr>
    </tbody>
  </table>
  <div class="shrink-box" data-testid="shrink-static">
    <Tag>{long}</Tag>
  </div>
  <div class="shrink-box" data-testid="shrink-filter">
    <Tag filter>{long}</Tag>
  </div>
  <div class="shrink-box" data-testid="shrink-sm">
    <Tag size="sm">{long}</Tag>
  </div>
  <div class="shrink-box" data-testid="shrink-lg">
    <Tag size="lg">{long}</Tag>
  </div>
  <div class="shrink-box" data-testid="shrink-icon">
    <Tag icon={IbmCloud}>{long}</Tag>
  </div>
  <div class="shrink-box" data-testid="shrink-filter-icon">
    <Tag filter icon={IbmCloud}>{long}</Tag>
  </div>
  <div class="shrink-box" data-testid="shrink-selectable">
    <SelectableTag>{long}</SelectableTag>
  </div>
  <div class="shrink-box" data-testid="shrink-operational">
    <OperationalTag>{long}</OperationalTag>
  </div>
</div>

<style>
  .shrink-box {
    display: inline-flex;
    border: 1px solid;
  }

  .shrink-table {
    border-spacing: 0;
  }

  .shrink-table td {
    padding: 0;
    border: 1px solid;
  }
</style>
