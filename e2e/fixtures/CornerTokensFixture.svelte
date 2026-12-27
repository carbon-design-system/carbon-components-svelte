<script lang="ts">
  import {
    Button,
    ButtonSet,
    Card,
    CardAction,
    CardBody,
    CardFooter,
    CardMedia,
    DataTable,
    InputGroup,
    NumberInput,
    Pagination,
    Stack,
    TextInput,
  } from "carbon-components-svelte";

  const headers = [{ key: "name", value: "Server" }] as const;
  const rows = [
    { id: "a", name: "web-01" },
    { id: "b", name: "db-02" },
  ];
</script>

<div
  style:--ccs-radius-control="8px"
  style:--ccs-radius-container="12px"
  style:--ccs-radius-overlay="8px"
>
  <Stack gap={5}>
    <ButtonSet>
      <Button kind="secondary">Cancel</Button>
      <Button>Send</Button>
    </ButtonSet>
    <InputGroup legendText="Address">
      <TextInput hideLabel labelText="Host" />
      <TextInput hideLabel labelText="Port" />
      <Button size="field">Go</Button>
    </InputGroup>
    <NumberInput labelText="Count" value={3} />
    <Card>
      <CardMedia slot="media"><div style:height="4rem"></div></CardMedia>
      <CardBody>Frankfurt</CardBody>
      <CardFooter>
        <CardAction><Button kind="ghost">Stop</Button></CardAction>
        <CardAction><Button kind="ghost">Restart</Button></CardAction>
      </CardFooter>
    </Card>
    <div>
      <DataTable size="short" {headers} {rows} />
      <Pagination totalItems={40} pageSizeInputDisabled pageInputDisabled />
    </div>
  </Stack>
</div>
