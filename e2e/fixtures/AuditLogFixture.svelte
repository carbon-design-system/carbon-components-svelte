<script lang="ts">
  import AuditLog from "../../docs/src/pages/framed/AuditLog/AuditLog.svelte";

  // The layout sweep measures the rows, not their skeleton.
  sessionStorage.setItem("delay", "0");
</script>

<AuditLog />
