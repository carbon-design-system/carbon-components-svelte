<script>
  import { Dropdown, matchWords } from "carbon-components-svelte";

  // Try "guss", "bremen", or "kesler".
  const items = [
    {
      id: "norvik",
      text: "Norvik Fasteners AS",
      description: "Bergen, until Dec 2027",
      group: "With a contract",
    },
    {
      id: "kessler",
      text: "Kessler Dichtungen",
      description: "Bremen, until Jun 2027",
      group: "With a contract",
    },
    {
      id: "ostsee",
      text: "Ostsee Guss",
      description: "Rostock, until Mar 2028",
      group: "With a contract",
    },
    {
      id: "halden",
      text: "Halden Stål",
      description: "Halden",
      group: "On request",
    },
    {
      id: "hansa",
      text: "Hansa Rohrbau",
      description: "Lübeck",
      group: "On request",
    },
    {
      id: "lindqvist",
      text: "Lindqvist Hydraulik",
      description: "Malmö",
      group: "On request",
    },
    {
      id: "vantaa",
      text: "Vantaa Bearings Oy",
      description: "Vantaa",
      group: "On request",
    },
    {
      id: "weserflug",
      text: "Weserflug Kabel",
      description: "Bremen",
      group: "On request",
    },
  ];
</script>

<Dropdown
  fullScreen
  labelText="Supplier"
  searchLabelText="Find a supplier"
  selectedId="norvik"
  {items}
  search={matchWords}
/>
