<script>
  import { FileTree } from "carbon-components-svelte";

  const paths = [
    "Makefile",
    "README.md",
    "go.mod",
    "db/migration/V41__returned_at.sql",
    "db/migration/V42__batch.sql",
    "platform/certs/ca.pem",
    "platform/pgpool/dial_linux.go",
    "platform/pgpool/pgpool.go",
    "platform/pgpool/pgpool_test.go",
    "services/fees/main.go",
    "services/ledger/internal/writer/main.go",
    "services/ledger/internal/writer/store.go",
  ];

  let activeId = "platform/pgpool/pgpool.go";
</script>

<FileTree
  labelText="Files"
  {paths}
  changes={{
    "db/migration/V41__returned_at.sql": "deleted",
    "db/migration/V42__batch.sql": "added",
    "platform/pgpool/dial_linux.go": "added",
    "platform/pgpool/pgpool.go": "modified",
    "services/fees/main.go": "conflict",
  }}
  problems={{ "platform/pgpool/pgpool.go": 2 }}
  expandedIds={["platform", "platform/pgpool", "services"]}
  bind:activeId
/>
