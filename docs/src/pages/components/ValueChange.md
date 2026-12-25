---
components: ["ValueChange"]
description: Value changes show what a setting was and what it is now, for one or two changes in a sentence, list or message.
---

<script>
  import { DescriptionList, DescriptionListItem, ValueChange } from "carbon-components-svelte";
</script>

## Basic

Set `from` to the value before the change and `to` to the value after it. Both stay readable, so nothing is crossed out. Screen readers read "From 8 GiB to 12 GiB".

<ValueChange from="8 GiB" to="12 GiB" />

## In a list

Use a [DescriptionList](/components/DescriptionList) to name each value.

<DescriptionList layout="horizontal">
  <DescriptionListItem term="Memory">
    <ValueChange from="8 GiB" to="12 GiB" />
  </DescriptionListItem>
  <DescriptionListItem term="Start">
    <ValueChange from="02:00" to="04:00" />
  </DescriptionListItem>
</DescriptionList>

## Three or more changes

Use a [DataTable](/components/DataTable) for three or more changes, with one column for the values now and one for the values after.

<FileSource src="/framed/ValueChange/ValueChangeTable" />

## Translation

Set `fromText` and `toText` to translate the words that screen readers read before each value.

<ValueChange from="8 GiB" to="12 GiB" fromText="Von" toText="auf" />
