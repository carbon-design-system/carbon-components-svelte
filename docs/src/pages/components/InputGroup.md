---
components: ["InputGroup"]
description: Input groups attach a button or a second field to an input, such as a code and its Apply button or an amount and its currency, with one shared message below.
---

<script>
  import { Box, Button, ContentSwitcher, DatePicker, DatePickerInput, Dropdown, InputGroup, NumberInput, Search, Select, SelectItem, Switch, TextInput } from "carbon-components-svelte";
  import Filter from "carbon-icons-svelte/lib/Filter.svelte";
  import Send from "carbon-icons-svelte/lib/Send.svelte";
</script>

## Basic

Wrap a field and a button in InputGroup, so the two read as one control and the button matches the field's height. Label the field itself.

<InputGroup>
  <TextInput labelText="Promo code" placeholder="WELCOME10" />
  <Button kind="tertiary">Apply</Button>
</InputGroup>

## Helper text

Helper text sits under the whole group. Pass the `describedBy` slot prop to the field so it is announced with it.

<InputGroup helperText="Lowercase letters, numbers and dashes" let:describedBy>
  <TextInput labelText="Workspace URL" placeholder="northwind" aria-describedby={describedBy} />
  <Button kind="tertiary">Check</Button>
</InputGroup>

## Email signup

Attach a primary button to a field, as a newsletter signup does. The button sits 1px from the field at its height, the label stays above the field alone, and the helper or error text runs under both. Use this rather than spacing a field and a button with your own CSS.

<InputGroup helperText="One email a month. Unsubscribe anytime." let:describedBy>
  <TextInput type="email" labelText="Email" placeholder="name@example.com" aria-describedby={describedBy} />
  <Button>Subscribe</Button>
</InputGroup>

## Icon button

An icon-only button is square at the field's height.

<InputGroup>
  <TextInput hideLabel labelText="Message" placeholder="Write a reply" />
  <Button icon={Send} iconDescription="Send" />
</InputGroup>

## Field set

When several fields make up one value, set `legendText` to name the set, and give each field its own hidden label. Fields share the row; to give one a fixed width, such as a currency beside an amount, wrap it in a Box with that width. For a unit that never changes, set `suffix` on the [NumberInput](/components/NumberInput#prefix-and-suffix) instead, or `currency` for [money](/components/NumberInput#money).

<InputGroup legendText="Price">
  <NumberInput hideLabel labelText="Amount" value={1200} hideSteppers />
  <Box width="6rem">
    <Select hideLabel labelText="Currency" selected="USD">
      <SelectItem value="USD" />
      <SelectItem value="EUR" />
      <SelectItem value="GBP" />
    </Select>
  </Box>
</InputGroup>

## Search and filters

A search and the controls that narrow it read as one bar. Fields split the row evenly; wrap one in a Box to give it a fixed width. A ContentSwitcher is as wide as its switches, and a DatePicker fills its share of the row.

<InputGroup>
  <Search labelText="Search components" placeholder="Search components" />
  <Box width="16rem">
    <Dropdown hideLabel labelText="Category" selectedId="all" items={[{ id: "all", text: "All categories" }, { id: "inputs", text: "Inputs" }]} />
  </Box>
  <Button kind="tertiary" icon={Filter} iconDescription="More filters" />
</InputGroup>

<InputGroup>
  <Search labelText="Search orders" placeholder="Order number or product" />
  <ContentSwitcher>
    <Switch text="All" />
    <Switch text="In progress" />
    <Switch text="Delivered" />
  </ContentSwitcher>
</InputGroup>

<InputGroup>
  <DatePicker datePickerType="single">
    <DatePickerInput hideLabel labelText="Since" placeholder="mm/dd/yyyy" />
  </DatePicker>
  <Dropdown hideLabel labelText="Status" selectedId="any" items={[{ id: "any", text: "Any status" }, { id: "open", text: "Open" }]} />
</InputGroup>

## Sizes

Set `size` on the group to size its fields; buttons, copy buttons, content switchers, overflow menus and menu buttons match their height. The group inherits the `size` of a parent `Form`.

<InputGroup size="sm">
  <TextInput labelText="Promo code" placeholder="WELCOME10" />
  <Button kind="tertiary">Apply</Button>
</InputGroup>

<InputGroup size="xl">
  <TextInput labelText="Promo code" placeholder="WELCOME10" />
  <Button kind="tertiary">Apply</Button>
</InputGroup>

## States

Reflect validation and interaction states. The message shows under the group, so it never pushes the button out of line. Pass the `invalid` or `warn` slot prop to the field it applies to, along with `describedBy`.

### Invalid

<InputGroup invalid invalidText="Enter a valid email address" let:describedBy let:invalid>
  <TextInput labelText="Email" value="maria@" aria-describedby={describedBy} {invalid} />
  <Button>Subscribe</Button>
</InputGroup>

### Warning

<InputGroup warn warnText="This code ends tonight" let:describedBy let:warn>
  <TextInput labelText="Promo code" value="FLASH20" aria-describedby={describedBy} {warn} />
  <Button kind="tertiary">Apply</Button>
</InputGroup>

### Disabled

Set `disabled` to `true` to disable every field and button in the group.

<InputGroup disabled>
  <TextInput labelText="Promo code" placeholder="WELCOME10" />
  <Button kind="tertiary">Apply</Button>
</InputGroup>
