<script lang="ts">
  import AuditLog from "../../docs/src/pages/framed/AuditLog/AuditLog.svelte";

  // The layout sweep measures the rows, not their skeleton, and always the
  // same ones: the new events would be in the list of a later mount.
  sessionStorage.setItem("delay", "0");
  sessionStorage.setItem("clock", "still");
</script>

<AuditLog />
