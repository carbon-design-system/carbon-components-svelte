<script lang="ts">
  import "carbon-components-svelte/css/viz.css";
  import { ChoroplethChart, TileGridMap } from "carbon-components-svelte/viz";

  type Ring = [number, number][];

  // A country that doesn't exist, in longitude and latitude.
  const shapes: Record<string, Ring[]> = {
    Northreach: [
      [
        [2, 50],
        [8, 52],
        [14, 52],
        [22, 49],
        [20, 44],
        [10, 43],
        [3, 45],
      ],
    ],
    Westmarch: [
      [
        [3, 45],
        [10, 43],
        [11, 37],
        [6, 33],
        [1, 36],
        [0, 41],
      ],
    ],
    Midlands: [
      [
        [10, 43],
        [20, 44],
        [23, 39],
        [18, 35],
        [11, 37],
      ],
    ],
    Eastvale: [
      [
        [20, 44],
        [22, 49],
        [31, 47],
        [33, 40],
        [23, 39],
      ],
    ],
    Southshore: [
      [
        [6, 33],
        [11, 37],
        [18, 35],
        [20, 30],
        [12, 27],
        [7, 29],
      ],
    ],
    Lakeland: [
      [
        [18, 35],
        [23, 39],
        [33, 40],
        [32, 33],
        [26, 29],
        [20, 30],
      ],
      // The lake.
      [
        [24, 36],
        [28, 36],
        [28, 33],
        [24, 33],
      ],
    ],
    Isles: [
      [
        [35, 35],
        [38, 36],
        [39, 33],
        [36, 32],
      ],
    ],
  };
  const features = Object.entries(shapes).map(([name, coordinates]) => ({
    type: "Feature",
    id: name.slice(0, 2).toUpperCase(),
    properties: { name },
    geometry: { type: "Polygon" as const, coordinates },
  }));
  const country = {
    features,
    data: [
      { region: "NO", late: 1.8 },
      { region: "WE", late: 3.1 },
      { region: "MI", late: 4.2 },
      { region: "EA", late: 6.2 },
      { region: "SO", late: 2.4 },
      { region: "LA", late: 9.4 },
    ],
    region: "region",
    value: "late",
    format: (value: number) => `${value.toFixed(1)}%`,
    subtitle: "Share of deliveries",
  } as const;
  const change = [
    { region: "NO", change: -4 },
    { region: "WE", change: 0 },
    { region: "MI", change: 2 },
    { region: "EA", change: 7 },
    { region: "SO", change: -8 },
    { region: "LA", change: 5 },
    { region: "IS", change: 1 },
  ];

  // On the edge, one beside another, outside the map.
  const depots = [
    { label: "Harbor", at: [2.5, 49], value: 1900 },
    { label: "Old town", at: [14, 40], value: 2600 },
    { label: "Station", at: [15.4, 40.4], value: 140 },
    { label: "Lakeside", at: [30, 37], value: 620 },
    { label: "Ferry", at: [37.5, 34.5] },
    { label: "Overseas", at: [-70, 10], value: 300 },
  ];

  const states = [
    ["CA", 9200],
    ["TX", 6400],
    ["NY", 5800],
    ["FL", 4100],
    ["IL", 2900],
    ["WA", 2700],
    ["PA", 2500],
    ["GA", 2100],
    ["CO", 1900],
    ["AZ", 1500],
    ["OH", 1400],
    ["MI", 1300],
    ["MN", 1100],
    ["AK", 70],
    ["HI", 170],
  ].map(([state, orders]) => ({
    state: String(state),
    orders: Number(orders),
  }));
  const europe = Object.entries({
    PT: 1.8,
    ES: 2.9,
    FR: 3.4,
    IT: 2.1,
    DE: 3.1,
    BE: 2.4,
    NL: 2.7,
    LU: 2.6,
    CH: 6.2,
    AT: 3.8,
    PL: 4.4,
    CZ: 4.1,
    SK: 5.2,
    SI: 3.3,
    DK: 5.6,
    GB: 9.4,
    IE: 8.1,
    HU: 5.9,
  }).map(([region, late]) => ({ region, late }));
  const halls = [
    { id: "Hall 1", label: "Hall 1", row: 0, column: 0 },
    { id: "Hall 2", label: "Hall 2", row: 0, column: 1 },
    { id: "Loading dock", label: "Loading dock", row: 1, column: 1 },
  ];
</script>

<main>
  <ChoroplethChart
    {...country}
    title="Late by region"
    toolbar
    data-testid="map"
  />
  <ChoroplethChart
    {...country}
    title="A region selected"
    height={240}
    selectable
    selected="MI"
    data-testid="map-selected"
  />
  <TileGridMap
    {...country}
    layout="europe"
    data={europe}
    title="Late by country"
    toolbar
    data-testid="tiles"
  />
  <TileGridMap
    {...country}
    layout="europe"
    data={europe}
    title="A country selected"
    selectable
    selected="CH"
    data-testid="tiles-selected"
  />
  <ChoroplethChart
    {features}
    data={change.slice(1)}
    region="region"
    value="change"
    title="Change by region"
    palette="red-cyan"
    height={240}
  />
  <TileGridMap
    layout={halls}
    data={[
      { region: "Hall 1", change: -4 },
      { region: "Hall 2", change: 6 },
      { region: "Loading dock", change: 0 },
    ]}
    region="region"
    value="change"
    title="Change by hall"
    palette="red-cyan"
    data-testid="halls"
  />
  <TileGridMap
    data={states}
    region="state"
    value="orders"
    title="Orders by state"
    palette="teal"
    data-testid="states"
  />
  <ChoroplethChart
    {features}
    data={country.data.map(({ region }) => ({ region, late: 4 }))}
    region="region"
    value="late"
    title="The same everywhere"
    height={240}
    data-testid="map-flat"
  />
  <ChoroplethChart
    {...country}
    title="Late by region, and the depots"
    points={depots}
    pointsLabel="Parcels"
    selectable
    toolbar
    data-testid="map-points"
  />
  <ChoroplethChart
    {features}
    title="Depots"
    points={depots}
    pointsLabel="Parcels"
    selectable
    selectedPoint="Lakeside"
    height={240}
    data-testid="map-only-points"
  />
  <ChoroplethChart {...country} title="Loading" height={200} loading />
  <TileGridMap {...country} data={[]} title="Empty" />
</main>

<style>
  main {
    display: grid;
    padding: 1rem;
    gap: 2rem 3rem;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 28rem), 1fr));
  }

  main > :global(*) {
    min-inline-size: 0;
  }
</style>
