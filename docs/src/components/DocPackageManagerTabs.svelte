<script lang="ts">
  import { Tab, TabContent, Tabs } from "carbon-components-svelte";
  import type { InstallCmds } from "../quick-start-snippets";
  import {
    PACKAGE_MANAGER_TAB_LABELS,
    PACKAGE_MANAGERS,
    packageManagerIndex,
  } from "../store";
  import CodeBlock from "./CodeBlock.svelte";
  import DocCodeBox from "./DocCodeBox.svelte";

  export let cmds: InstallCmds;
</script>

<Tabs
  selected={$packageManagerIndex}
  on:change={(e) => packageManagerIndex.set(e.detail)}
>
  {#each PACKAGE_MANAGERS as pm (pm)}
    <Tab label={PACKAGE_MANAGER_TAB_LABELS[pm]} />
  {/each}
  <svelte:fragment slot="content">
    {#each PACKAGE_MANAGERS as pm (pm)}
      <TabContent flush class="doc-code-tab">
        <DocCodeBox>
          <CodeBlock type="single" language="bash" code={cmds[pm]} />
        </DocCodeBox>
      </TabContent>
    {/each}
  </svelte:fragment>
</Tabs>
