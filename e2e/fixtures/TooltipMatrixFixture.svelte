<script lang="ts">
  // Every direction and alignment of the components that include the tooltip
  // mixins, for the computed-style snapshot (`crassus capture`), less
  // TooltipDefinition and TooltipIcon, which `TooltipAlignsFixture` holds.
  import Button from "carbon-components-svelte/Button/Button.svelte";
  import CodeSnippet from "carbon-components-svelte/CodeSnippet/CodeSnippet.svelte";
  import CopyButton from "carbon-components-svelte/CopyButton/CopyButton.svelte";
  import PasswordInput from "carbon-components-svelte/TextInput/PasswordInput.svelte";
  import TooltipIcon from "carbon-components-svelte/TooltipIcon/TooltipIcon.svelte";
  import Information from "carbon-icons-svelte/lib/Information.svelte";

  const directions4 = ["top", "right", "bottom", "left"] as const;
  const aligns = ["start", "center", "end"] as const;
</script>

<section data-testid="button-icon-only-matrix">
  {#each directions4 as tooltipPosition (tooltipPosition)}
    {#each aligns as tooltipAlignment (tooltipAlignment)}
      <Button
        data-testid="btn-{tooltipPosition}-{tooltipAlignment}"
        icon={Information}
        iconDescription="Button {tooltipPosition}/{tooltipAlignment}"
        {tooltipPosition}
        {tooltipAlignment}
      />
    {/each}
  {/each}
</section>

<!-- Inset, so the pointer the host parks in the window's corner opens no
     tooltip at its edge. -->
<section data-testid="password-input-matrix" style="width: 70%">
  {#each directions4 as tooltipPosition (tooltipPosition)}
    {#each aligns as tooltipAlignment (tooltipAlignment)}
      <PasswordInput
        data-testid="pw-{tooltipPosition}-{tooltipAlignment}"
        labelText="Password {tooltipPosition}/{tooltipAlignment}"
        {tooltipPosition}
        {tooltipAlignment}
      />
    {/each}
  {/each}
</section>

<section data-testid="copy-button-matrix">
  <!--
    CopyButton portals its tooltip by default; only an explicit
    `portalTooltip={false}` renders the CSS-only trigger this fixture is
    covering. Its own SCSS never varies by position/alignment (always
    bottom/center), so a single instance exercises the whole rule.
  -->
  <CopyButton data-testid="copy-button" portalTooltip={false} />
</section>

<section data-testid="code-snippet-matrix">
  <!-- Same portalTooltip default as CopyButton; each `type` renders its own
       markup and CSS-only caret/feedback rules. -->
  <CodeSnippet
    data-testid="snippet-single"
    type="single"
    code="npm install carbon-components-svelte"
    portalTooltip={false}
  />
  <CodeSnippet
    data-testid="snippet-multi"
    type="multi"
    code={"line one\nline two\nline three"}
    portalTooltip={false}
  />
  <CodeSnippet
    data-testid="snippet-inline"
    type="inline"
    code="npm install"
    portalTooltip={false}
  />
</section>

<section data-testid="tooltip-nested-trigger">
  <!--
    `--cds-tooltip-*` inherits, so the top/start trigger must keep its own
    geometry inside the left one. It is raw markup, since a button can't
    nest in a button.
  -->
  <TooltipIcon
    data-testid="ti-nested-outer"
    tooltipText="Outer (left)"
    icon={Information}
    direction="left"
  >
    <svelte:fragment slot="tooltipText">
      Outer (left)
      <span
        class="bx--tooltip__trigger bx--tooltip--top bx--tooltip--align-start"
        data-testid="nested-inner-probe"
      >
        Inner probe (top/start)
      </span>
    </svelte:fragment>
  </TooltipIcon>
</section>
