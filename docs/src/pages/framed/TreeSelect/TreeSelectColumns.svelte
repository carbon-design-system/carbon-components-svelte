<script>
  import { Stack, TreeSelect } from "carbon-components-svelte";

  const nodes = [
    {
      id: "body",
      text: "Body and cab",
      nodes: [
        {
          id: "glass",
          text: "Glass",
          nodes: [
            { id: "side-windows", text: "Side windows" },
            { id: "windshields", text: "Windshields" },
          ],
        },
        { id: "mirrors", text: "Mirrors" },
        { id: "seats", text: "Seats" },
      ],
    },
    {
      id: "brakes",
      text: "Brakes",
      nodes: [
        {
          id: "air-supply",
          text: "Air supply",
          nodes: [
            { id: "air-dryers", text: "Air dryers" },
            { id: "compressors", text: "Compressors" },
            { id: "valves", text: "Valves" },
          ],
        },
        {
          id: "discs-and-pads",
          text: "Discs and pads",
          nodes: [
            { id: "brake-discs", text: "Brake discs" },
            {
              id: "brake-pads",
              text: "Brake pads",
              nodes: [
                { id: "front-axle", text: "Front axle" },
                { id: "rear-axle", text: "Rear axle" },
                { id: "trailer", text: "Trailer" },
              ],
            },
            { id: "wear-sensors", text: "Wear sensors" },
          ],
        },
        { id: "hoses", text: "Hoses" },
      ],
    },
    {
      id: "electrical",
      text: "Electrical",
      nodes: [
        { id: "batteries", text: "Batteries" },
        { id: "lights", text: "Lights" },
      ],
    },
    {
      id: "engine",
      text: "Engine",
      nodes: [
        { id: "filters", text: "Filters" },
        { id: "gaskets", text: "Gaskets" },
      ],
    },
    { id: "tools", text: "Tools" },
  ];

  let categoryId = "front-axle";
  let shelfId = "discs-and-pads";
</script>

<Stack gap={6}>
  <TreeSelect
    labelText="Category"
    label="Choose a category"
    {nodes}
    layout="columns"
    selectable="leaf"
    bind:selectedId={categoryId}
  />
  <TreeSelect
    labelText="Parts on this shelf"
    label="Choose a category"
    {nodes}
    layout="columns"
    bind:selectedId={shelfId}
  />
</Stack>
