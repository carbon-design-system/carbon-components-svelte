<script lang="ts">
  import {
    Button,
    CodeSnippet,
    TextInput,
    Theme,
    UserAvatar,
  } from "carbon-components-svelte";
  import Add from "carbon-components-svelte/icons/Add.svelte";

  const params = new URLSearchParams(location.search);
</script>

<Theme theme="white" />

<main>
  <section id="contrast">
    <p class="faint">Faint</p>
    <p class="large faint">Faint and large</p>
    <div class="dark">
      <Button id="on-app" kind="ghost">On the app's color</Button>
    </div>
    <p class="faint faded">Faded</p>
    <p class="picture">On a picture</p>
    <button type="button" class="faint" disabled>Disabled</button>
    <CodeSnippet type="multi" code="npm install" disabled />
  </section>

  <section id="target">
    <div class="row">
      <button type="button" id="crowded" class="small" aria-label="a"></button>
      <button type="button" id="beside" class="small" aria-label="b"></button>
    </div>
    <div class="row apart">
      <button type="button" class="small" aria-label="c"></button>
      <button type="button" class="small" aria-label="d"></button>
    </div>
    <p>Read <a href="#a">one</a> <a href="#b">two</a> in a sentence.</p>
  </section>

  <section id="overflow">
    <p id="cut" class="cut">A text that is longer than its box</p>
    <p class="cut ellipsis" title="A text that is longer than its box">
      A text that is longer than its box
    </p>
  </section>

  <section id="spacing">
    <div id="odd" class="odd">13px and 16px</div>
    <div class="odd">The same rule again</div>
    <div class="edge">A border and 15px</div>
    <div class="room">Room for a menu</div>
  </section>

  <section id="type">
    <p id="odd-type" class="odd-type">15px <span>and what is in it</span></p>
  </section>

  <section id="color">
    <p id="hex" class="hex">A hex</p>
    <p id="off" class="off">No token has it</p>
    <div id="rival" class="rival">Two tokens have it</div>
    <div id="line" class="line">A line on one side</div>
    <svg width="16" height="16" class="hex"><rect width="16" height="16" /></svg
    >
  </section>

  <section id="library">
    <UserAvatar name="Ada Lovelace" />
    <TextInput labelText="Name" value="Ada" />
    <Button icon={Add} iconDescription="Add a person to the project" />
  </section>

  {#if params.has("wide")}
    <div id="wide" class="wide"><span class="wide">Wide</span></div>
  {/if}
</main>

<style>
  main,
  section {
    display: grid;
    gap: var(--cds-spacing-05);
  }
  main :global(*) {
    box-sizing: border-box;
  }
  section {
    font-size: var(--cds-body-compact-01-font-size);
    line-height: var(--cds-body-compact-01-line-height);
  }
  button {
    font: inherit;
  }
  .faint {
    color: color-mix(in srgb, var(--cds-text-primary) 45%, white);
  }
  .large {
    font-size: var(--cds-heading-04-font-size);
    line-height: var(--cds-heading-04-line-height);
  }
  .dark {
    background: var(--cds-background-inverse);
  }
  .faded {
    opacity: 0.5;
  }
  .picture {
    background: linear-gradient(white, gray);
  }
  .row {
    display: flex;
    gap: 2px;
  }
  .apart {
    gap: var(--cds-spacing-04);
  }
  .small {
    inline-size: 16px;
    block-size: 16px;
    padding: 0;
  }
  .cut {
    overflow: hidden;
    inline-size: 80px;
    white-space: nowrap;
  }
  .ellipsis {
    text-overflow: ellipsis;
  }
  .odd {
    padding-block: 13px;
    padding-inline: 16px;
  }
  .edge {
    border: 1px solid transparent;
    padding: 15px;
  }
  .room {
    padding-block-end: 200px;
  }
  .odd-type {
    font-size: 15px;
    line-height: 20px;
  }
  .hex {
    color: #525252;
  }
  .off {
    color: #8a2b06;
  }
  .rival {
    background: #ffffff;
  }
  .line {
    border-inline-start: 2px solid #0f62fe;
    border-block-end: 1px solid var(--cds-border-strong);
  }
  .wide {
    inline-size: 120vw;
  }
</style>
