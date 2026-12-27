<script lang="ts">
  import {
    CidrInput,
    FluidForm,
    Layer,
    Stack,
    TextInput,
  } from "carbon-components-svelte";

  const avoid = [
    { id: "prod", value: "10.0.0.0/24", label: "Production" },
    { id: "stage", value: "10.0.8.0/21", label: "Staging" },
  ];

  let subnet = "";
  let subnetValid = true;
  let lastChange = "";
  let submitted = false;
</script>

<Stack gap={7}>
  <div data-testid="cidr-default">
    <CidrInput
      labelText="Subnet"
      placeholder="10.0.1.0/24"
      within="10.0.0.0/16"
      {avoid}
      bind:value={subnet}
      bind:valid={subnetValid}
      on:change={(event) =>
        (lastChange = `${event.detail.valid} ${event.detail.range?.cidr ?? ""}`)}
    />
    <output data-testid="cidr-default-valid">{subnetValid}</output>
    <output data-testid="cidr-default-change">{lastChange}</output>
  </div>

  <!-- One field invalid beside valid ones, at each size. -->
  {#each ["sm", "md", "xl"] as const as size}
    <div data-testid="cidr-row-{size}">
      <Stack orientation="horizontal" gap={5}>
        <CidrInput {size} labelText="VPC" value="10.0.0.0/16" />
        <CidrInput {size} labelText="Subnet" value="10.240.0.5/24" />
        <TextInput {size} labelText="Name" value="app-tier" />
      </Stack>
    </div>
  {/each}

  <div data-testid="cidr-outside">
    <CidrInput labelText="Subnet" within="10.0.0.0/16" value="10.1.0.0/24" />
  </div>

  <div data-testid="cidr-overlap">
    <CidrInput labelText="Subnet" {avoid} value="10.0.0.128/25" />
  </div>

  <div data-testid="cidr-format">
    <CidrInput labelText="Subnet" value="10.0.300.0/24" />
  </div>

  <div data-testid="cidr-warn">
    <CidrInput
      labelText="Subnet"
      value="10.0.0.0/28"
      warn
      warnText="A /28 leaves 11 usable addresses after reserved ones."
    />
  </div>

  <div data-testid="cidr-ipv6">
    <CidrInput family="ipv6" labelText="IPv6 prefix" value="2001:db8::/56" />
  </div>

  <div data-testid="cidr-any">
    <CidrInput
      family="any"
      labelText="Allowed range"
      helperText="An IPv4 or IPv6 block."
    />
  </div>

  <div data-testid="cidr-hidden-label">
    <CidrInput labelText="Subnet" hideLabel value="10.0.1.0/24" />
  </div>

  <div data-testid="cidr-disabled">
    <CidrInput labelText="Subnet" disabled value="10.0.1.0/24" />
  </div>

  <div data-testid="cidr-readonly">
    <CidrInput labelText="Subnet" readonly value="10.0.1.0/24" />
  </div>

  <div data-testid="cidr-layer">
    <Layer>
      <CidrInput labelText="Subnet" value="10.0.1.0/24" />
      <Layer>
        <CidrInput labelText="Subnet" value="10.0.0.5/24" />
        <Layer>
          <CidrInput labelText="Subnet" value="10.0.2.0/24" />
        </Layer>
      </Layer>
    </Layer>
  </div>

  <div data-testid="cidr-fluid">
    <FluidForm>
      <CidrInput labelText="Subnet" value="10.0.1.0/24" />
      <CidrInput labelText="Subnet" value="10.240.0.5/24" />
    </FluidForm>
  </div>

  <div data-testid="cidr-form">
    <form on:submit|preventDefault={() => (submitted = true)}>
      <CidrInput labelText="Subnet" {avoid} />
    </form>
    <output data-testid="cidr-form-submitted">{submitted}</output>
  </div>

  <div data-testid="cidr-narrow" style="width: 240px">
    <CidrInput
      family="ipv6"
      labelText="IPv6 prefix"
      value="2001:db8:85a3::/48"
    />
  </div>
</Stack>
