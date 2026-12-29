<script lang="ts">
  import {
    Checkbox,
    ComboBox,
    ContentSwitcher,
    InlineNotification,
    NumberInput,
    ProgressBar,
    PromptInput,
    RadioButton,
    RadioButtonGroup,
    Slider,
    Switch,
    Tab,
    Tabs,
    TextInput,
    ToastNotification,
    Toggle,
  } from "carbon-components-svelte";

  // `?plain` leaves the tokens out.
  const isPlain = new URLSearchParams(location.search).has("plain");
  if (!isPlain) document.documentElement.classList.add("tactile-tokens");
</script>

<main>
  <div>
    <TextInput labelText="Supplier" value="Orsund Freight" />
    <ComboBox
      labelText="Account"
      items={[{ id: "operations", text: "Operations" }]}
      selectedId="operations"
    />
    <Checkbox checked labelText="Receipt" />
    <Checkbox labelText="Contract" />
    <Checkbox disabled labelText="Locked file" />
    <Checkbox disabled checked labelText="Signed" />
    <RadioButtonGroup legendText="Pay on" name="day" selected="friday">
      <RadioButton labelText="Friday" value="friday" />
      <RadioButton labelText="Monday" value="monday" />
      <RadioButton disabled labelText="Sunday" value="sunday" />
    </RadioButtonGroup>
    <Toggle toggled labelText="Remind me" />
    <Toggle labelText="Copy me" />
    <NumberInput disabled labelText="Copies" value={2} />
  </div>
  <div>
    <ContentSwitcher labelText="Period">
      <Switch text="Week" />
      <Switch text="Month" />
      <Switch text="Year" disabled />
    </ContentSwitcher>
    <Tabs aria-label="Invoices">
      <Tab label="Open" />
      <Tab label="Paid" />
      <Tab label="All" />
    </Tabs>
    <InlineNotification
      lowContrast
      kind="warning"
      title="Due today."
      subtitle="Marlow, 362.75 euro"
    />
    <InlineNotification
      kind="error"
      title="Not sent."
      subtitle="No account for Orsund"
    />
    <ToastNotification
      lowContrast
      kind="success"
      title="Paid"
      subtitle="Halden, 1,280.00 euro"
      caption="Today, 14:02"
    />
    <ProgressBar labelText="Budget used" value={62} helperText="62%" />
    <Slider labelText="Limit" value={40} />
    <PromptInput labelText="Ask" placeholder="Which bills are late?" />
  </div>
</main>

<style>
  :global(.tactile-tokens) {
    --ccs-field-shadow: inset 0 1px 2px rgb(20 28 40 / 0.2);
    --ccs-field-focus-fill: #ffffff;
    --ccs-mark-edge: #868b92;
    --ccs-mark-fill: #f2f4f6;
    --ccs-mark-shadow: inset 0 1px 2px rgb(20 28 40 / 0.2);
    --ccs-choice-color: #0f62fe;
    --ccs-choice-disabled: #c3c8ce;
    --ccs-choice-shadow: inset 0 1px 0 rgb(255 255 255 / 0.4);
    --ccs-radio-fill: #0f62fe;
    --ccs-radio-dot: #ffffff;
    --ccs-toggle-fill: #868b92;
    --ccs-toggle-shadow: inset 0 1px 2px rgb(0 0 0 / 0.45);
    --ccs-toggle-knob-shadow: 0 1px 2px rgb(0 0 0 / 0.55);
    --ccs-switcher-tray: #e9ecef;
    --ccs-switcher-tray-shadow: inset 0 1px 2px rgb(20 28 40 / 0.2);
    --ccs-switcher-pad: 3px;
    --ccs-switcher-line: transparent;
    --ccs-switcher-align: center;
    --ccs-switcher-weight: 600;
    --ccs-switcher-selected: #ffffff;
    --ccs-switcher-shadow: 0 1px 2px rgb(20 28 40 / 0.3);
    --ccs-switcher-text: #161616;
    --ccs-tab-rail: 0px;
    --ccs-tab-line: 0px;
    --ccs-tab-fill: var(--cds-layer-selected);
    --ccs-tab-radius: 0.75rem;
    --ccs-notification-edge: 0px;
    --ccs-notification-line: 0.35;
    --ccs-notification-disc: #ffffff;
    --ccs-notification-disc-shadow: 0 1px 2px rgb(20 28 40 / 0.14);
    --ccs-notification-disc-size: 30px;
    --ccs-groove-fill: #e3e6ea;
    --ccs-groove-shadow: inset 0 1px 2px rgb(20 28 40 / 0.25);
    --ccs-progress-shadow: inset 0 1px 0 rgb(255 255 255 / 0.5);
    --ccs-slider-size: 6px;
    --ccs-slider-handle-size: 20px;
    --ccs-slider-handle-grow: 1;
    --ccs-slider-handle-fill: linear-gradient(#ffffff, #f1f3f5);
    --ccs-slider-handle-shadow: 0 0 0 1px #868b92;
  }

  main {
    display: grid;
    align-items: start;
    padding: 1rem;
    gap: 2rem;
    grid-template-columns: repeat(auto-fit, minmax(min(18rem, 100%), 1fr));
  }

  main > div {
    display: grid;
    min-width: 0;
    gap: 1rem;
  }
</style>
