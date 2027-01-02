<script lang="ts">
  import {
    Button,
    RadioTile,
    Swatch,
    Tag,
    TextInput,
    Theme,
    Tile,
  } from "carbon-components-svelte";
  import type { CarbonTheme } from "carbon-components-svelte/src/Theme/Theme.svelte";
  import type { ThemeTokens } from "carbon-components-svelte/src/Theme/create-theme.js";
  import { contrastRatio } from "carbon-components-svelte/src/utils/color-contrast.js";
  import { SpanWaterfall } from "carbon-components-svelte/viz";
  import { onMount } from "svelte";
  import { tokenValue } from "../../../theme-builder";
  import { money, RUN, WAYS } from "./_budget";
  import { receiveTheme } from "./_receive";
  import { showStates } from "./_states";

  let theme: CarbonTheme = "white";
  let tokens: ThemeTokens = {};

  onMount(() => {
    showStates();
    return receiveTheme((preview) => {
      ({ theme, tokens } = preview);
    });
  });

  const [cheapest, , dearest] = WAYS;

  const buttons = [
    {
      name: "Main button",
      kind: "primary",
      text: "Use this plan",
      more: `${money(cheapest.total)} at year end`,
    },
    {
      name: "Second button",
      kind: "secondary",
      text: "Ask for more",
      more: "Until July 31",
    },
  ] as const;
  const buttonStates = [
    { id: "rest", name: "Rest" },
    { id: "hover", name: "Hover" },
    { id: "pressed", name: "Pressed" },
    { id: "focus", name: "Focus" },
    { id: "disabled", name: "Disabled" },
  ];
  const choices = [
    { id: "selected", name: "Selected", way: cheapest },
    { id: "rest", name: "Not selected", way: dearest },
    { id: "hover", name: "Hover", way: cheapest },
    { id: "focus", name: "Focus", way: cheapest },
    { id: "disabled", name: "Disabled", way: cheapest },
  ];

  const spans = [
    { ...RUN[1], name: "Ran", group: "Done" },
    { ...RUN[3], name: "Failed", group: "Failed" },
    { ...RUN[4], name: "Planned", group: "Next" },
  ];

  $: panel = tokenValue({ theme, tokens } as never, "layer");
  $: colors = [
    { name: "Text", token: "text-primary" },
    { name: "Second text", token: "text-secondary" },
    { name: "Links", token: "link-primary" },
    { name: "Errors", token: "text-error" },
    { name: "Edges of fields", token: "border-strong" },
  ].map(({ name, token }) => {
    const color = tokenValue({ theme, tokens } as never, token);
    return { name, color, ratio: contrastRatio(color, panel) };
  });
</script>

<Theme {theme} {tokens} />

<main class="states">
  {#each buttons as { name, kind, text, more } (name)}
    <section>
      <h2>{name}</h2>
      <!-- A picture of each state: nothing here can be pressed. -->
      <div class="samples" inert>
        {#each buttonStates as state (state.id)}
          <div data-state={state.id}>
            <p>{state.name}</p>
            <div class="page">
              <Button
                {kind}
                size="xl"
                fullWidth
                secondaryLabel={more}
                disabled={state.id === "disabled"}>{text}</Button
              >
            </div>
          </div>
        {/each}
      </div>
    </section>
  {/each}

  <section>
    <h2>Choice</h2>
    <div class="samples" inert>
      {#each choices as { id, name, way } (id)}
        <div data-state={id}>
          <p>{name}</p>
          <div class="page">
            <RadioTile
              value={id}
              name={id}
              fullHeight
              checked={id === "selected"}
              disabled={id === "disabled"}
            >
              <span class="way" class:over={way.over}>
                <b>{money(way.total)}</b>
                <strong>{way.name}</strong>
                <span>{way.note}</span>
              </span>
            </RadioTile>
          </div>
        </div>
      {/each}
    </div>
  </section>

  <section>
    <h2>On a panel</h2>
    <div class="panels page">
      <Tile>
        <h3>Time</h3>
        <SpanWaterfall
          data={spans}
          id="id"
          start="start"
          end="end"
          parent={() => null}
          label="name"
          group="group"
          failed={(span) => span.group === "Failed"}
          absolute
          utc
          locale="en-GB"
          size="lg"
          groups={{
            Done: "var(--cds-viz-neutral)",
            Failed: "var(--cds-viz-negative)",
            Next: "var(--cds-viz-interactive)",
          }}
          criticalPath={false}
          legend={false}
        />
      </Tile>
      <Tile>
        <h3>Fields and tags</h3>
        <div class="fields">
          <TextInput labelText="Purchase order" value="PO-40221" />
          <TextInput
            labelText="Purchase order"
            value="PO-4022"
            invalid
            invalidText="Needs 5 digits"
          />
        </div>
        <div class="tags">
          <Tag type="red">Overdue</Tag>
          <Tag type="green">Paid</Tag>
          <Tag type="blue">New</Tag>
          <Tag>Recurring</Tag>
          <Tag type="outline">Draft</Tag>
        </div>
      </Tile>
      <Tile>
        <h3>Contrast</h3>
        <ul>
          {#each colors as { name, color, ratio } (name)}
            <li>
              <Swatch cssColor={color} />
              <span>{name}</span>
              <span class="value">{color}</span>
              <span class="value">{ratio?.toFixed(1) ?? ""}</span>
            </li>
          {/each}
        </ul>
      </Tile>
    </div>
  </section>
</main>

<style>
  /* A page of its own, as the preview beside it. */
  :global(body.framed:has(.states)) {
    padding: 0;
  }

  .states {
    display: grid;
    gap: 1.5rem;
    padding: 1.5rem;
  }

  /* Only the samples lie on the fill of the page: a theme's text may not be
     readable on all of it. */
  .page {
    padding: 1rem 0.5rem;
    background: var(--ccs-page-fill, transparent) fixed;
  }

  section {
    display: grid;
    gap: 1rem;
    grid-template-columns: 7rem minmax(0, 1fr);
  }

  h2,
  h3 {
    font-family: var(--ccs-font-heading, inherit);
    font-size: var(--cds-heading-01-font-size, 0.875rem);
    font-weight: 600;
    line-height: 1.375;
  }

  h2 {
    align-self: center;
  }

  /* In the middle of the samples, not of the samples and their names. */
  h2:has(+ .samples) {
    margin-block-start: 1.5rem;
  }

  h3 {
    margin-block-end: 1rem;
  }

  .samples {
    display: grid;
    row-gap: 1rem;
    grid-template-columns: repeat(5, minmax(0, 1fr));
  }

  .samples > div {
    display: grid;
    gap: 0.5rem;
    grid-template-rows: auto 1fr;
  }

  p {
    padding-inline: 0.5rem;
    color: var(--cds-text-secondary);
    font-size: 0.75rem;
    line-height: 1rem;
  }

  .way {
    display: grid;
  }

  .way b {
    font-family: var(--ccs-font-heading, inherit);
    font-size: 1.75rem;
    font-variant-numeric: tabular-nums;
    font-weight: 400;
    line-height: 2.25rem;
    white-space: nowrap;
  }

  .way strong {
    font-weight: 600;
  }

  .over b {
    color: var(--cds-text-error);
  }

  .panels {
    display: grid;
    gap: max(var(--ccs-panel-gap, 0px), 12px);
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .fields {
    display: grid;
    gap: 1rem;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    margin-block-end: 1rem;
  }

  .tags {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }

  li {
    display: grid;
    align-items: center;
    font-size: 0.875rem;
    gap: 0.75rem;
    grid-template-columns: auto 1fr auto 2.5rem;
    line-height: 1.75rem;
  }

  .value {
    color: var(--cds-text-secondary);
    font-variant-numeric: tabular-nums;
    text-align: end;
  }

  @media (max-width: 65.98rem) {
    section {
      gap: 0.75rem;
      grid-template-columns: minmax(0, 1fr);
    }

    h2:has(+ .samples) {
      margin-block-start: 0;
    }

    .panels {
      grid-template-columns: minmax(0, 1fr);
    }
  }

  @media (max-width: 41.98rem) {
    .samples {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .way b {
      font-size: 1.5rem;
      line-height: 2rem;
    }
  }
</style>
