<script lang="ts">
  import UploadList from "carbon-components-svelte/UploadList/UploadList.svelte";
  import type { UploadTasks } from "../../src/FileUploader/upload-tasks.js";

  export let uploads: UploadTasks;
  export let onclose: () => void = () => {};
</script>

<UploadList
  tasks={$uploads}
  {...$$restProps}
  on:retry={({ detail }) => uploads.retry(detail.file)}
  on:cancel={({ detail }) => uploads.remove(detail.file)}
  on:pause={() => uploads.pause()}
  on:resume={() => uploads.resume()}
  on:close={onclose}
/>
