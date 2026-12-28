<script lang="ts">
  import "carbon-components-svelte/css/viz.css";
  import { Link, Stack, UserAvatar } from "carbon-components-svelte";
  import { Heatmap } from "carbon-components-svelte/viz";

  const NAMES = [
    "Hana Mori",
    "Farid Rahimi",
    "Ines Albrecht",
    "Piotr Nowak",
    "Emil Lindqvist",
    "Ada Lind",
    "Nils Berger",
    "Tomas Oliveira",
  ];
  const waits = NAMES.flatMap((who, r) =>
    NAMES.filter((other) => other !== who).map((other, c) => ({
      who,
      other,
      minutes: ((r * 7 + c * 11) % 9) * 45 + 15,
    })),
  );

  const services = ["checkout", "inventory-reservations-worker", "search"];
  const errors = services.flatMap((service, s) =>
    ["Mon", "Tue", "Wed"].map((day, d) => ({
      service,
      day,
      errors: (d * 7 + s * 13) % 23,
    })),
  );

  let selected: { row: string; column: string } | null = {
    row: "Ada Lind",
    column: "Hana Mori",
  };
</script>

<main style="padding: 1rem;">
  <h1 class="bx--visually-hidden">Heads of a heatmap</h1>
  <Stack gap={7}>
    <div data-testid="people" style="max-width: 26rem;">
      <Heatmap
        data={waits}
        x="other"
        y="who"
        value="minutes"
        xOrder={NAMES}
        title="Who waits for whom, in minutes"
        rowHeader="Waits"
        format={{ maximumFractionDigits: 0 }}
        cellLabels
        selectable
        bind:selected
      >
        <UserAvatar slot="column" let:column size="sm" name={column} />
        <div slot="row" let:row class="person">
          <UserAvatar size="sm" name={row} />
          {row}
        </div>
      </Heatmap>
    </div>
    <div data-testid="links" style="max-width: 20rem;">
      <Heatmap
        data={errors}
        x="day"
        y="service"
        value="errors"
        title="Errors by service"
      >
        <Link slot="row" let:row href="#{row}">{row}</Link>
      </Heatmap>
    </div>
  </Stack>
</main>

<style>
  .person {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }
</style>
