<script lang="ts">
  import {
    CopyText,
    StructuredList,
    StructuredListBody,
    StructuredListCell,
    StructuredListRow,
  } from "carbon-components-svelte";

  const params = new URLSearchParams(location.search);
  if (params.has("rtl")) document.documentElement.dir = "rtl";

  const sha = "697189126cdfeb13f6f5f31f462ba2ff366cbe66";
  const digest =
    "sha256:6e1f3ab07c91d2e84f5b60a7c3d9184e2b7f05a6c8d1e39f42b07a5c6d8e9f10";
</script>

<StructuredList condensed flush aria-label="Ids">
  <StructuredListBody>
    <StructuredListRow>
      <StructuredListCell>Commit</StructuredListCell>
      <StructuredListCell>
        <CopyText
          text={sha}
          short={7}
          href="#/commit"
          feedback="All 40 copied"
        />
      </StructuredListCell>
    </StructuredListRow>
    <StructuredListRow>
      <StructuredListCell>Image</StructuredListCell>
      <StructuredListCell>
        <CopyText text={digest} short={19} />
      </StructuredListCell>
    </StructuredListRow>
    <StructuredListRow>
      <StructuredListCell>Tag</StructuredListCell>
      <StructuredListCell>
        <CopyText text="v2.14" short={7} />
      </StructuredListCell>
    </StructuredListRow>
    <StructuredListRow>
      <StructuredListCell>Endpoint</StructuredListCell>
      <StructuredListCell>
        <CopyText text="postgres-prod-01.acme.io:5432" href="#/endpoint" />
      </StructuredListCell>
    </StructuredListRow>
  </StructuredListBody>
</StructuredList>
