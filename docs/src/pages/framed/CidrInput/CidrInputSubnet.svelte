<script>
  import { Button, CidrInput, Form, Stack } from "carbon-components-svelte";

  const subnets = [
    { id: "web", value: "10.0.0.0/24", label: "web-tier" },
    { id: "db", value: "10.0.8.0/21", label: "db-tier" },
  ];

  let value = "";
  let suggestion = "";
  let created = "";

  function handleChange(event) {
    const { issue } = event.detail;
    suggestion = issue?.code === "host-bits" ? issue.suggestion : "";
  }

  function applySuggestion() {
    value = suggestion;
    suggestion = "";
  }

  function handleSubmit(event) {
    event.preventDefault();
    created = value;
  }
</script>

<Form on:submit={handleSubmit}>
  <Stack gap={6}>
    <CidrInput
      name="cidr"
      required
      labelText="Subnet block"
      placeholder="10.0.1.0/24"
      within="10.0.0.0/16"
      avoid={subnets}
      bind:value
      on:change={handleChange}
    />
    <Stack orientation="horizontal" gap={3}>
      <Button type="submit">Create subnet</Button>
      {#if suggestion}
        <Button kind="ghost" on:click={applySuggestion}>
          Use {suggestion}
        </Button>
      {/if}
    </Stack>
    {#if created}
      <p>Created {created}.</p>
    {/if}
  </Stack>
</Form>
