<script lang="ts">
  import ShortcutHelp from "carbon-components-svelte/ShortcutProvider/ShortcutHelp.svelte";
  import ShortcutProvider from "carbon-components-svelte/ShortcutProvider/ShortcutProvider.svelte";
  import { shortcut } from "carbon-components-svelte/ShortcutProvider/shortcut.js";
  import { keyboardShortcut } from "carbon-components-svelte/utils/keyboard-shortcut.js";

  export let open = false;
  export let helpKeys = "?";
  export let scoped = false;
  export let disabled = false;
  export let singleKeys = true;
  export let onFilter = () => {};
  export let onSearch = () => {};
</script>

<ShortcutProvider bind:singleKeys>
  <button type="button" use:keyboardShortcut={{ shortcut: "/", run: onSearch }}
    >Find</button
  >
  <output data-testid="single-keys">{singleKeys}</output>
  <ShortcutHelp bind:open shortcut={helpKeys} />
  <input data-testid="field" aria-label="Name" />
  <button
    type="button"
    {disabled}
    use:shortcut={{
      keys: "mod+k",
      label: "Open command palette",
      onTrigger: () => {},
    }}>Search</button
  >
  <div
    use:shortcut={{
      keys: "mod+s",
      label: "Save draft",
      onTrigger: () => {},
    }}
  >
    <button type="button">Save</button>
  </div>
  <div use:shortcut={{ keys: "f", label: "Filter", onTrigger: onFilter }}>
    <button type="button">Filter</button>
  </div>
  {#if scoped}
    <ShortcutProvider titleText="Edit profile">
      <div
        use:shortcut={{
          keys: "mod+s",
          label: "Save profile",
          onTrigger: () => {},
        }}
      >
        <button type="button">Save profile</button>
      </div>
    </ShortcutProvider>
  {/if}
</ShortcutProvider>
