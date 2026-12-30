---
components: ["OrgChart"]
description: Org chart shows who leads whom, with a card per person and lines from each manager to their reports.
keywords: ["hierarchy", "organization", "team", "reporting line", "manager"]
---

<script>
  import { OrgChart } from "carbon-components-svelte/viz";

  const people = [
    { id: "ines", lead: null, name: "Inês Duarte", job: "Site manager" },
    { id: "tomas", lead: "ines", name: "Tomás Reis", job: "Production", team: "Production" },
    { id: "rita", lead: "tomas", name: "Rita Lopes", job: "Press shop", team: "Production" },
    { id: "omar", lead: "tomas", name: "Omar Said", job: "Welding", team: "Production" },
    { id: "ana", lead: "tomas", name: "Ana Pinto", job: "Paint", team: "Production" },
    { id: "noor", lead: "ines", name: "Noor Haddad", job: "Quality", team: "Quality" },
    { id: "jonas", lead: "noor", name: "Jonas Berg", job: "Testing", team: "Quality" },
    { id: "marek", lead: "ines", name: "Marek Nowak", job: "Logistics", team: "Logistics" },
    { id: "clara", lead: "marek", name: "Clara Neri", job: "Packing", team: "Logistics" },
    { id: "paul", lead: "marek", name: "Paul Weiss", job: "Warehouse", team: "Logistics" },
  ];

  /** @type {ReadonlyArray<string | number>} */
  let collapsed = ["tomas"];
  let selected = null;
</script>

## Basic

Import `OrgChart` from `carbon-components-svelte/viz` and load `carbon-components-svelte/css/viz.css` after `all.css`. With a single-theme stylesheet such as `g100.css`, load the matching `viz-g100.css` instead.

Use it to show who leads whom. For names only, use a [TreeChart](/components/TreeChart), which takes less room.

Pass one row per person, with an `id` and that of the manager as `parent`. A row without a manager in the data is at the top. `sublabel` is the second line of a card, such as a job.

<OrgChart data={people} id="id" parent="lead" label="name" sublabel="job" title="Who leads whom" />

Reports who lead no one stand in a column under their manager. When the chart is wider than its place, all cards stand in one column. Set `compact` to `false` to stand all reports beside each other where there is room.

<OrgChart data={people.slice(0, 7)} id="id" parent="lead" label="name" sublabel="job" compact={false} title="Who leads whom" />

## Teams

Set `group` for a square in the color of the team, and `colors` to fix a color. Press a team in the legend to hide it, with everyone who reports to it.

<OrgChart data={people} id="id" parent="lead" label="name" sublabel="job" group="team" toolbar title="Who leads whom" />

## Folded

Press a card with a count to fold its reports away, or to show them. Bind `collapsed` to the ids of those managers, or listen to `toggle`.

<OrgChart data={people} id="id" parent="lead" label="name" sublabel="job" group="team" bind:collapsed title="Who leads whom" />

## Select

With `selectable`, press a card to select it, and its count to fold its reports. `cardWidth` is the width of a card. A longer name is cut, and is whole in the tooltip and in the table.

<OrgChart data={people} id="id" parent="lead" label="name" sublabel="job" selectable bind:selected cardWidth={144} title="Who leads whom" />

<div>Selected: {selected ?? "none"}</div>

## Loading and empty

<OrgChart id="id" parent="lead" loading title="Who leads whom" />

<OrgChart id="id" parent="lead" emptyText="No one yet" title="Who leads whom" />

## Accessibility

The chart is one tab stop and works as a slider, with one step per card, each manager before their reports. Up and Down go to the card before and after. Right unfolds a card, or goes to the first report. Left folds it, or goes to the manager. Enter or Space selects, or folds when nothing can be selected. Each is read as "Tomás Reis, Production, reports to Inês Duarte, 3 reports, expanded". `summary` changes the words. The data table lists everyone with their manager. In high contrast, the squares keep their colors.
