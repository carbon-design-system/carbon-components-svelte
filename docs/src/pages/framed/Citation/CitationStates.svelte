<script>
  import { Citation, Link } from "carbon-components-svelte";
</script>

<p>
  <Citation
    sources={[4]}
    labelText={() => "Source 4, Schedule of the nightly batch"}
  >
    On 2 December the nightly batch moved from 04:00 to 02:00.
    <svelte:fragment slot="card">
      <strong>Schedule of the nightly batch</strong>
      <p>From 2 December the batch starts at 02:00 instead of 04:00.</p>
      <small>
        The page was moved or deleted. This is the text from 2 December 2026.
      </small>
    </svelte:fragment>
  </Citation>
  <Citation sources={[5]} labelText={() => "Source 5, no access"}>
    The two small nodes get more memory on 11 January.
    <svelte:fragment slot="card">
      <strong>You don't have access to this source</strong>
      <p>It is in SharePoint, Finance.</p>
      <Link href="#request-access">Request access</Link>
    </svelte:fragment>
  </Citation>
</p>
