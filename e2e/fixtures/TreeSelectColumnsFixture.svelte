<script lang="ts">
  import { Modal, TextInput, TreeSelect } from "carbon-components-svelte";

  type Part = {
    id: string;
    text: string;
    disabled?: boolean;
    hasChildren?: boolean;
    nodes?: Part[];
  };
  type Names = ReadonlyArray<string | { [name: string]: Names }>;

  // ?any: a branch can be chosen, ?id: the chosen node, ?width: of the field
  // in px, ?search: a field with a search, ?load=slow|fail|never, ?end: at the
  // end of the line, ?low: at the end of the page, ?modal, ?off: a branch is
  // disabled, ?fluid, ?long: 300 parts in one branch.
  const params = new URLSearchParams(location.search);
  const width = Number(params.get("width") ?? 672);
  const load = params.get("load");

  const TREE: Names = [
    {
      "Body and cab": [
        { Doors: ["Handles", "Hinges", "Locks"] },
        { Glass: ["Rear windows", "Side windows", "Windshields"] },
        "Mirrors",
        "Seats",
      ],
    },
    {
      Brakes: [
        { "Air supply": ["Air dryers", "Compressors", "Tanks", "Valves"] },
        {
          "Discs and pads": [
            "Brake discs",
            { "Brake pads": ["Front axle", "Rear axle", "Trailer"] },
            "Wear sensors",
          ],
        },
        { "Drums and shoes": ["Brake drums", "Brake shoes"] },
        "Hoses",
      ],
    },
    { Cooling: ["Fans", "Hoses", "Radiators", "Thermostats"] },
    { Drivetrain: ["Axles", "Clutch", "Propeller shaft"] },
    { Electrical: ["Batteries", "Starters and alternators"] },
    { Engine: ["Gaskets", "Injection"] },
    { Steering: ["Pumps", "Tie rods"] },
    { Suspension: ["Air springs", "Shock absorbers", "Stabilizers"] },
    { "Tires and wheels": ["Rims", "Tires", "Wheel nuts"] },
    "Tools",
  ];

  const slug = (text: string) => text.toLowerCase().replaceAll(" ", "-");

  function read(list: Names, above: string): Part[] {
    return list.map((entry) => {
      if (typeof entry === "string") {
        const isLazy = entry === "Tools" && load !== null;
        return { id: above + slug(entry), text: entry, hasChildren: isLazy };
      }
      const [text, below] = Object.entries(entry)[0];
      const id = above + slug(text);
      return {
        id,
        text,
        disabled: params.has("off") && text === "Cooling",
        nodes: read(below, `${id}/`),
      };
    });
  }

  const nodes = read(TREE, "");
  if (params.has("long")) {
    nodes.push({
      id: "small",
      text: "Small parts",
      nodes: Array.from({ length: 300 }, (_, index) => ({
        id: `small/${index}`,
        text: `Part ${index}`,
      })),
    });
  }

  async function loadChildren(node: Part): Promise<Part[]> {
    if (load === "never") await new Promise(() => {});
    await new Promise((resolve) => setTimeout(resolve, 200));
    if (load === "fail") throw new Error("offline");
    return ["Jacks", "Wrenches"].map((text) => ({
      id: `${node.id}/${slug(text)}`,
      text,
    }));
  }

  let selectedId: string | undefined = params.get("id") ?? undefined;
  let path: ReadonlyArray<string> = [];
  let expandedIds: ReadonlyArray<string> = [];
  let modalOpen = params.has("modal");

  $: field = {
    labelText: "Category",
    label: "Choose a category",
    placeholder: "Search categories",
    layout: "columns" as const,
    selectable: params.has("any") ? ("any" as const) : ("leaf" as const),
    filterable: params.has("search"),
    size: (params.get("size") ?? undefined) as "sm" | undefined,
    disabled: params.has("disabled"),
    fluid: params.has("fluid"),
    invalid: params.has("invalid"),
    invalidText: "Choose a category.",
    nodes,
    loadChildren,
  };
</script>

<div class="page" class:end={params.has("end")} class:low={params.has("low")}>
  {#if params.has("modal")}
    <Modal
      bind:open={modalOpen}
      modalHeading="New part"
      primaryButtonText="Add the part"
      secondaryButtonText="Cancel"
      on:click:button--secondary={() => (modalOpen = false)}
    >
      <TreeSelect {...field} bind:selectedId bind:path bind:expandedIds />
    </Modal>
  {:else}
    <div style:max-width="{width}px" class="form">
      <TextInput labelText="Name" value="Brake pad set, front axle" />
      <TreeSelect {...field} bind:selectedId bind:path bind:expandedIds />
      <TextInput labelText="Supplier" value="Rhönbrems" />
    </div>
  {/if}
</div>
<p data-testid="path">{path.join(" > ")}</p>
<p data-testid="expanded">{expandedIds.join(" > ")}</p>

<style>
  .page {
    display: flex;
    padding: 2rem 1rem;
  }

  .form {
    display: grid;
    flex: 1;
    gap: 1.5rem;
    min-width: 0;
  }

  .end {
    justify-content: flex-end;
  }

  .low {
    padding-top: calc(100vh - 16rem);
  }

  p {
    padding-inline: 1rem;
    font-size: 0.75rem;
  }
</style>
