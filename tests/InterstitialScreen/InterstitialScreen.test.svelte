<script lang="ts">
  import InterstitialScreen from "carbon-components-svelte/InterstitialScreen/InterstitialScreen.svelte";
  import InterstitialScreenBody from "carbon-components-svelte/InterstitialScreen/InterstitialScreenBody.svelte";
  import InterstitialScreenFooter from "carbon-components-svelte/InterstitialScreen/InterstitialScreenFooter.svelte";
  import InterstitialScreenHeader from "carbon-components-svelte/InterstitialScreen/InterstitialScreenHeader.svelte";
  import InterstitialScreenView from "carbon-components-svelte/InterstitialScreen/InterstitialScreenView.svelte";
  import type { ComponentProps } from "svelte";

  export let open: ComponentProps<InterstitialScreen>["open"] = false;
  export let isFullScreen: ComponentProps<InterstitialScreen>["isFullScreen"] = false;
  export let launcherButtonRef: ComponentProps<InterstitialScreen>["launcherButtonRef"] =
    undefined;
  export let returnFocusTo: ComponentProps<InterstitialScreen>["returnFocusTo"] =
    null;
  export let bindLauncher = true;
  /** Renders a second opener that is not `launcherButtonRef`. */
  export let showOtherOpener = false;

  let launcher: HTMLButtonElement;
  $: launcherButtonRef = bindLauncher ? launcher : undefined;

  export let title = "";
  export let subTitle = "";
  export let hideProgressIndicator = false;
  export let stepCount = 1;
  /** 1-based step to leave out, so it can be inserted after mount. */
  export let hiddenStep = 0;
  export let skipButtonText = "Skip";
  export let loadingAction: ComponentProps<InterstitialScreenFooter>["loadingAction"] =
    "";

  export let onclose: ((event: CustomEvent) => void) | undefined = undefined;
  export let onaction: ((event: CustomEvent) => void) | undefined = undefined;
</script>

<button type="button" bind:this={launcher} on:click={() => (open = true)}>
  Open launcher
</button>

{#if showOtherOpener}
  <button type="button" on:click={() => (open = true)}>Open other</button>
{/if}

<InterstitialScreen
  bind:open
  {isFullScreen}
  {launcherButtonRef}
  {returnFocusTo}
  on:close={(e) => onclose?.(e)}
>
  <InterstitialScreenHeader {title} {subTitle} {hideProgressIndicator} />
  <InterstitialScreenBody>
    {#each Array.from({ length: stepCount }) as _, i (i)}
      {#if i + 1 !== hiddenStep}
        <InterstitialScreenView stepTitle={`Step ${i + 1}`}>
          <p>Content {i + 1}</p>
        </InterstitialScreenView>
      {/if}
    {/each}
  </InterstitialScreenBody>
  <InterstitialScreenFooter
    {skipButtonText}
    bind:loadingAction
    on:action={(e) => onaction?.(e)}
  />
</InterstitialScreen>
