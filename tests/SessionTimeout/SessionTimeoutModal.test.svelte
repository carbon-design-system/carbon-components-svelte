<script lang="ts">
  import SessionTimeoutModal from "carbon-components-svelte/SessionTimeout/SessionTimeoutModal.svelte";
  import type { ComponentProps } from "svelte";

  export let timer: ComponentProps<SessionTimeoutModal>["timer"];
  export let options: Partial<ComponentProps<SessionTimeoutModal>> = {};
  export let field = true;
  export let onevent: (name: string) => void = () => {};
</script>

<button type="button">Page button</button>
<SessionTimeoutModal
  {timer}
  {...options}
  on:extend={() => onevent("extend")}
  on:signout={() => onevent("signout")}
  on:signin={() => onevent("signin")}
  on:signin:other={() => onevent("signin:other")}
>
  <svelte:fragment slot="signIn">
    {#if field}
      <label>Password <input type="password" /></label>
    {/if}
  </svelte:fragment>
</SessionTimeoutModal>
