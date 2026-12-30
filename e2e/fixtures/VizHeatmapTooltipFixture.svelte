<script lang="ts">
  import "carbon-components-svelte/css/viz.css";
  import { Stack } from "carbon-components-svelte";
  import { Heatmap } from "carbon-components-svelte/viz";

  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const hours = Array.from(
    { length: 12 },
    (_, i) => `${String(i * 2).padStart(2, "0")}:00`,
  );
  const requests = days.flatMap((day, d) =>
    hours.map((hour, h) => ({
      day,
      hour,
      // Saturday's import was down for a morning.
      requests:
        d === 5 && h > 2 && h < 6
          ? null
          : Math.round(
              900 + 700 * Math.sin((h - 3) / 2) * (d > 4 ? 0.3 : 1) + d * 41,
            ),
    })),
  );
  const revenue = ["North", "South"].flatMap((region, r) =>
    ["Q1", "Q2", "Q3", "Q4"].map((quarter, q) => ({
      region,
      quarter,
      revenue: r === 1 && q > 1 ? 1_250_400 * q : 40 + q * 7 + r * 11,
    })),
  );
</script>

<main style="padding: 1rem;">
  <h1 class="bx--visually-hidden">Tooltip of a heatmap</h1>
  <Stack gap={7}>
    <div data-testid="requests" style="max-width: 44rem;">
      <Heatmap
        data={requests}
        x="hour"
        y="day"
        value="requests"
        title="Requests by day and hour"
        format={{ maximumFractionDigits: 0 }}
        noValueText="Not measured"
      />
    </div>
    <div data-testid="revenue" style="max-width: 24rem;">
      <Heatmap
        data={revenue}
        x="quarter"
        y="region"
        value="revenue"
        valueLabel="Revenue"
        title="Revenue by region"
        format={{ maximumFractionDigits: 0 }}
        size="sm"
        cellLabels
        selectable
      >
        <svelte:fragment slot="cell" let:cell let:formattedValue>
          {formattedValue}
          {cell.value > 1000 ? "(forecast, not audited)" : ""}
        </svelte:fragment>
      </Heatmap>
    </div>
  </Stack>
</main>
