<script>
  import { FieldRepeater, TextInput } from "carbon-components-svelte";

  let servers = ["10.0.0.2", "10.0.0.3"];
</script>

<FieldRepeater
  bind:items={servers}
  layout="row"
  legendText="DNS servers"
  itemName="server"
  createItem={() => ""}
  min={1}
  max={3}
  minText={() => "A network needs at least 1 server."}
  maxText={(max) => `That is the maximum of ${max} servers.`}
  let:index
>
  <TextInput labelText="IP address" bind:value={servers[index]} />
</FieldRepeater>
