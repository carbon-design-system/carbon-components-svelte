<script lang="ts">
  import Button from "carbon-components-svelte/Button/Button.svelte";
  import CopyButton from "carbon-components-svelte/CopyButton/CopyButton.svelte";
  import FileUploaderButton from "carbon-components-svelte/FileUploader/FileUploaderButton.svelte";
  import Search from "carbon-components-svelte/Search/Search.svelte";
  import PasswordInput from "carbon-components-svelte/TextInput/PasswordInput.svelte";
  import ToggleButton from "carbon-components-svelte/ToggleButtonGroup/ToggleButton.svelte";
  import ToggleButtonGroup from "carbon-components-svelte/ToggleButtonGroup/ToggleButtonGroup.svelte";
  import HeaderAction from "carbon-components-svelte/UIShell/HeaderAction.svelte";
  import Add from "carbon-icons-svelte/lib/Add.svelte";

  export let component:
    "button" | "copy" | "file" | "header" | "password" | "search" | "toggle";
  export let hideTooltip = true;
  export let portalTooltip: boolean | undefined = undefined;
</script>

{#if component === "button"}
  <Button icon={Add} iconDescription="Add" {hideTooltip} {portalTooltip} />
{:else if component === "file"}
  <FileUploaderButton
    labelText=""
    icon={Add}
    iconDescription="Upload"
    {hideTooltip}
  />
{:else if component === "search"}
  <Search expandable labelText="Search" {hideTooltip} {portalTooltip} />
{:else if component === "copy"}
  <CopyButton text="us-east-1" iconDescription="Copy region" {hideTooltip} />
{:else if component === "password"}
  <PasswordInput
    labelText="Password"
    showPasswordLabel="Show password"
    {hideTooltip}
    {portalTooltip}
  />
{:else if component === "toggle"}
  <ToggleButtonGroup labelText="Actions">
    <ToggleButton value="add" icon={Add} iconDescription="Add" {hideTooltip} />
  </ToggleButtonGroup>
{:else}
  <HeaderAction iconDescription="Notifications" {hideTooltip} />
{/if}
