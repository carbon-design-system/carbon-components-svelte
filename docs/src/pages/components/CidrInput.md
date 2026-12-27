---
components: ["CidrInput"]
description: A text field for an IP address block, such as a VPC or subnet range. It shows the block's range and address count, and checks that it fits where it must.
keywords: ["cidr", "ip address", "subnet", "network", "ipv4", "ipv6", "prefix"]
---

<script>
  import { CidrInput, FluidForm, LayoutDirection, Stack } from "carbon-components-svelte";

  const subnets = [
    { id: "web", value: "10.0.0.0/24", label: "web-tier" },
    { id: "db", value: "10.0.8.0/21", label: "db-tier" },
  ];

  let subnet = "10.0.4.0/22";
  let subnetValid = true;
</script>

## Basic

Type a block as an address and a prefix length, such as 10.240.0.0/24. While the value is a block, the helper text shows its first and last addresses and how many addresses it holds.

<CidrInput labelText="Subnet" placeholder="10.240.0.0/24" value="10.240.0.0/24" />

## Value

### Binding

Bind to `value` for the text, and to `valid` to know whether it is a block that passes every check. The value follows what is typed, valid or not. The `change` event also carries the parsed range, written canonically, and the issue when there is one.

<Stack gap={5}>
  <CidrInput labelText="Subnet" within="10.0.0.0/16" bind:value={subnet} bind:valid={subnetValid} />
  <div>value: {subnet}, valid: {subnetValid}</div>
</Stack>

### Address count

The count is formatted for `locale`. Set `rangeText` to write the helper text yourself; return an empty string to show `helperText` instead. `helperText` shows while the value is not a block.

<Stack gap={7}>
  <CidrInput labelText="Netz" locale="de-DE" value="10.0.0.0/8" />
  <CidrInput labelText="Subnet" helperText="A block from /16 to /28." />
</Stack>

### IPv6

Set `family` to `"ipv6"` for IPv6 blocks, or to `"any"` for both. Addresses can be written with or without `::` compression and in either case; the range shows them in their canonical form.

<Stack gap={7}>
  <CidrInput family="ipv6" labelText="IPv6 prefix" value="2001:DB8:0:0::/56" />
  <CidrInput family="any" labelText="Allowed range" value="::ffff:192.0.2.0/120" />
</Stack>

## Validation

A message waits until the person leaves the field after changing it, or submits the form. Once it shows, it clears as soon as the value is fixed. A value set from outside, such as one loaded from a server, is checked at once.

| Do | Why |
| --- | --- |
| Check `valid`, or the `change` event's range, before using the value. | `value` holds what is typed, so the page can show it back. |
| Keep the value as typed, and offer the fixed block. | Rewriting it on blur changes what the person entered without telling them. |
| Use `within` and `avoid` for the rules you know on the page, and `invalid` for what only the server knows. | The checks run as the person types; a server answer comes later and takes precedence. |

A wrapping form does not submit while the value is not valid. The submit, or <DocKbd label="Enter" /> in the field, shows the message and moves focus to the field.

### Host bits

A block's address ends in zeros past the prefix. An address with host bits set, such as 10.240.0.5/24, is an error that suggests the block it belongs to.

<CidrInput labelText="Subnet" value="10.240.0.5/24" />

### Inside a block

Set `within` to the block the value must fit inside, such as a VPC's range.

<CidrInput labelText="Subnet" within="10.0.0.0/16" value="10.1.0.0/24" />

### Avoiding blocks in use

Set `avoid` to the blocks the value must not overlap, such as the subnets already in use. Give an item a `label` to name it in the message, or pass the block as a string.

<CidrInput labelText="Subnet" avoid={subnets} value="10.0.0.128/25" />

### Messages

Each message is a function prop: `formatInvalidText`, `hostBitsInvalidText`, `outsideInvalidText` and `overlapInvalidText`. They receive the blocks the message names, wrapped in Unicode isolates so they read left to right in a right-to-left language. Use them to translate the messages.

<CidrInput
  labelText="Sous-réseau"
  within="10.0.0.0/16"
  value="10.1.0.0/24"
  outsideInvalidText={(within) => `Saisissez un bloc compris dans ${within}.`}
/>

### Server errors

Use `invalid` and `invalidText` for a problem only the server can see, such as a block another team reserved. Use `warn` for a block that works but may not be what was meant.

<Stack gap={7}>
  <CidrInput labelText="Subnet" value="10.0.12.0/24" invalid invalidText="10.0.12.0/24 is reserved for the shared services VPC." />
  <CidrInput labelText="Subnet" value="10.0.0.0/28" warn warnText="A /28 leaves 11 usable addresses after reserved ones." />
</Stack>

## Right to left

An address reads left to right in every language, so on a right-to-left page the field runs left to right and keeps the value at the page's start. The addresses in the helper text and the messages keep their order too.

<LayoutDirection dir="rtl">
  <CidrInput family="ipv6" labelText="IPv6 prefix" value="2001:db8::/120" />
</LayoutDirection>

## Sizes

Set `size` to control the field height. The default is 40px. It inherits the `size` of a parent `Form`.

<Stack gap={7}>
  <CidrInput size="sm" labelText="Subnet" value="10.0.1.0/24" />
  <CidrInput size="xl" labelText="Subnet" value="10.0.1.0/24" />
</Stack>

## Fluid

Inside a `FluidForm`, or with `fluid`, the field is a fluid field. A fluid field shows no helper text, so it shows no range.

<FluidForm>
  <CidrInput labelText="Subnet" value="10.240.0.5/24" />
</FluidForm>

## Use cases

### Create a subnet

A form for a new subnet inside a VPC, clear of the subnets in use. The component suggests the block for an address with host bits set; the page reads the suggestion from the `change` event and offers it as a button.

<FileSource src="/framed/CidrInput/CidrInputSubnet" />

## States

### Disabled

Set `disabled` to `true` to prevent interaction.

<CidrInput labelText="Subnet" disabled value="10.0.1.0/24" />

### Read-only

A read-only field still shows the range.

<CidrInput labelText="Subnet" readonly value="10.0.1.0/24" />

### Hidden label

Hide the label visually by setting `hideLabel` to `true`. The label remains available to screen readers.

<CidrInput labelText="Subnet" hideLabel value="10.0.1.0/24" />
