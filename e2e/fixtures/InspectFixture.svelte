<script>
  import {
    Button,
    ContentSwitcher,
    Switch,
    Theme,
    ThemeZone,
  } from "carbon-components-svelte";

  const transition =
    new URLSearchParams(location.search).get("transition") === "true";
</script>

<Theme theme="white" />

<p id="token" class="token">A token</p>
<p id="hex" class="hex">A hex</p>
<p id="same" class="same">The hex of a token</p>
<p id="own-token" class="own-token">The app's variable for a token</p>
<p id="own-hex" class="own-hex">The app's variable for a hex</p>
<p id="mix" class="mix">Mixed from a token</p>
<p id="inline" style="color: #da1e28; margin: var(--cds-spacing-05) 13px">
  A style
</p>
<p id="own-layer" class="token" style="--cds-layer-01: #ffe">
  A token set here
</p>
<div class="hex"><p id="inherited">Inherited</p></div>

<div id="spacing" class="spacing"><span>a</span><span>b</span></div>
<div dir="rtl"><div id="rtl" class="sides">From right to left</div></div>

<p id="type-token" class="type-token">A type token</p>
<p id="type-class" class="bx--type-heading-03">A type class</p>
<p id="type-odd" class="type-odd">Off the scale</p>

<div class="picture"><p id="on-picture">On a picture</p></div>
<div class="faded"><p id="on-faded">Faded</p></div>
<p id="faint" class="faint">Faint</p>
<button id="plain" type="button">The browser's own colors</button>

<div id="lines" class="lines">Lines</div>

<Button id="button">Save</Button>
<Button id="disabled" disabled>Disabled</Button>
<label id="disabled-label" class="faint">Name <input disabled /></label>
<p id="clear" class="clear">Transparent</p>
<ContentSwitcher>
  <Switch id="switch" text="Day" />
  <Switch text="Night" />
</ContentSwitcher>
<ThemeZone theme="g100"><p id="zone" class="token">A theme</p></ThemeZone>
<p id="moving" class="token" class:moving={transition}>Moving</p>

<style>
  .token {
    color: var(--cds-text-secondary);
    background: var(--cds-layer-01);
  }
  .hex {
    color: #da1e29;
  }
  .same {
    color: #161616;
  }
  .own-token {
    --brand: var(--cds-support-error);
    color: var(--brand);
  }
  .own-hex {
    --brand: #123456;
    color: var(--brand);
  }
  .mix {
    color: color-mix(in srgb, var(--cds-text-primary) 50%, red);
  }
  .spacing {
    --space: var(--cds-spacing-03);
    display: flex;
    gap: var(--space) 1rem;
    padding: 13px var(--cds-spacing-05, 1rem) 0 1px;
    margin-block-start: calc(var(--cds-spacing-05) * 2);
  }
  .spacing {
    padding-left: 1.5rem;
  }
  .sides {
    padding-inline: var(--cds-spacing-07) var(--cds-spacing-02);
  }
  .type-token {
    font-size: var(--cds-body-compact-02-font-size);
    line-height: var(--cds-body-compact-02-line-height);
  }
  .type-odd {
    font-size: 15px;
    line-height: 20px;
  }
  .picture {
    background: linear-gradient(red, blue);
  }
  .faded {
    opacity: 0.5;
  }
  .faint {
    color: #949494;
  }
  .clear {
    color: transparent;
  }
  .lines {
    border-block-end: 1px solid var(--cds-border-strong);
    border-inline-start: 2px solid #0f62fe;
  }
  .moving {
    transition: color 1s;
  }
</style>
