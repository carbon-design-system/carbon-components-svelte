<script lang="ts">
  import "carbon-components-svelte/css/viz.css";
  import { OrgChart, TreeChart } from "carbon-components-svelte/viz";

  // What a pump is made of.
  const pump = [
    ["pump", null, "Pump P40"],
    ["drive", "pump", "Drive"],
    ["motor", "drive", "Motor"],
    ["winding", "motor", "Winding"],
    ["rotor", "motor", "Rotor"],
    ["shell", "motor", "Shell"],
    ["coupling", "drive", "Coupling"],
    ["control", "drive", "Control"],
    ["board", "control", "Board"],
    ["sensor", "control", "Sensor"],
    ["cable", "control", "Cable"],
    ["housing", "pump", "Housing"],
    ["casting", "housing", "Casting"],
    ["metal", "casting", "Metal"],
    ["machining", "casting", "Machining"],
    ["flange", "housing", "Flange"],
    ["paint", "housing", "Paint"],
    ["wheel", "pump", "Wheel"],
    ["impeller", "wheel", "Impeller"],
    ["bearings", "wheel", "Bearings"],
    ["seals", "wheel", "Seals"],
    ["assembly", "pump", "Assembly"],
    ["labor", "assembly", "Labor"],
    ["test", "assembly", "Test"],
  ].map(([id, parent, name]) => ({
    id: id as string,
    parent,
    name: name as string,
  }));
  const tree = {
    data: pump,
    id: "id",
    parent: "parent",
    label: "name",
  } as const;

  // Who leads whom at a site.
  const people = [
    ["ines", null, "Inês Duarte", "Site manager", ""],
    ["tomas", "ines", "Tomás Reis", "Production", "Production"],
    ["rita", "tomas", "Rita Lopes", "Press shop", "Production"],
    ["omar", "tomas", "Omar Said", "Welding", "Production"],
    ["ana", "tomas", "Ana Pinto", "Paint", "Production"],
    ["noor", "ines", "Noor Haddad", "Quality", "Quality"],
    ["jonas", "noor", "Jonas Berg", "Testing", "Quality"],
    ["marek", "ines", "Marek Nowak", "Logistics", "Logistics"],
    ["clara", "marek", "Clara Neri", "Packing", "Logistics"],
    ["paul", "marek", "Paul Weiss", "Warehouse", "Logistics"],
  ].map(([id, lead, name, job, team]) => ({
    id: id as string,
    lead,
    name: name as string,
    job,
    team,
  }));
  const org = {
    data: people,
    id: "id",
    parent: "lead",
    label: "name",
    sublabel: "job",
    group: "team",
  } as const;
</script>

<main>
  <TreeChart
    {...tree}
    title="What a pump is made of"
    subtitle="P40"
    toolbar
    data-testid="tree"
  />
  <TreeChart
    {...tree}
    title="Folded"
    collapsed={["motor", "housing", "wheel"]}
    selectable
    selected="coupling"
    data-testid="tree-folded"
  />
  <TreeChart
    {...tree}
    data={pump.slice(0, 11)}
    title="In the last column"
    type="dendrogram"
    height={200}
    data-testid="dendrogram"
  />
  <TreeChart
    title="Long names"
    data={[
      { id: "A name that is much longer than a column can be", parent: null },
      {
        id: "Another one that is a good deal longer than that",
        parent: "A name that is much longer than a column can be",
      },
      {
        id: "مضخة المياه",
        parent: "A name that is much longer than a column can be",
      },
    ]}
    id="id"
    parent="parent"
    data-testid="tree-long"
  />
  <div class="wide">
    <OrgChart
      {...org}
      title="Who leads whom"
      subtitle="Corsby, Porto"
      toolbar
      data-testid="org"
    />
  </div>
  <div class="wide">
    <OrgChart
      {...org}
      title="Side by side"
      data={people.slice(0, 7)}
      compact={false}
      selectable
      selected="jonas"
      collapsed={["tomas"]}
      data-testid="org-wide"
    />
  </div>
  <OrgChart
    title="Units"
    data={[
      { id: "Corsby", parent: null },
      { id: "Porto", parent: "Corsby" },
      { id: "Consolidated pump assembly", parent: "Corsby" },
    ]}
    id="id"
    parent="parent"
    data-testid="org-names"
  />
  <TreeChart {...tree} title="Loading" data={[]} loading />
  <OrgChart {...org} title="Empty" data={[]} />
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

  .wide {
    grid-column: 1 / -1;
  }
</style>
