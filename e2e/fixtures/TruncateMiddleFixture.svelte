<script lang="ts">
  import { Truncate, truncate } from "carbon-components-svelte";

  const params = new URLSearchParams(location.search);
  const width = params.get("width") ?? "160";

  const months = ["september", "october", "november", "december"];
  // Where the names begin to differ.
  const start = 11;

  let name = "chargeback-dispute-evidence.pdf";
</script>

<main
  dir={params.has("rtl") ? "rtl" : undefined}
  style="box-sizing: border-box; width: calc({width}px + 2rem); padding: 1rem"
>
  {#each months as month (month)}
    <Truncate clamp="middle" clampFrom={start} data-testid={month}>
      statements-{month}.parquet
    </Truncate>
  {/each}
  <Truncate clamp="middle" reveal="tooltip" data-testid="file">{name}</Truncate>
  <Truncate clamp="middle" clampFrom="/" data-testid="path">
    /logs/openshift/payments-core/settlement.log
  </Truncate>
  <Truncate clamp="middle" clampFrom="@" data-testid="email">
    wilhelmina.vandenberg@ibm.com
  </Truncate>
  <Truncate clamp="middle" data-testid="emoji">
    team-👩‍👩‍👧-offsite-🇫🇷-photos-🇩🇪-final.zip
  </Truncate>
  <Truncate clamp="middle" data-testid="fits">README.md</Truncate>
  <Truncate clamp="middle" data-testid="markup">
    <strong>settlement-worker</strong>-7f9c5d.log
  </Truncate>
  <p use:truncate={{ clamp: "middle", clampFrom: "/" }} data-testid="action">
    https://cloud.ibm.com/observe/logs/eu-de
  </p>
  <div style="display: inline-flex; max-width: 100%">
    <Truncate clamp="middle" tag="span" data-testid="shrink">{name}</Truncate>
  </div>
  <div style="display: inline-flex; max-width: 100%">
    <Truncate clamp="middle" tag="span" dir="auto" data-testid="shrink-arabic">
      عقد.pdf
    </Truncate>
  </div>
  <button type="button" on:click={() => (name = "readme.md")}>Rename</button>
</main>
