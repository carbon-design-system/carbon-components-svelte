<script>
  import {
    Button,
    Checkbox,
    InlineNotification,
    Link,
    Stack,
    Tag,
    TextInput,
    Theme,
    Tile,
    Toggle,
  } from "carbon-components-svelte";
</script>

<Theme
  theme="g90"
  tokens={{
    "button-primary": "#d02670",
    "button-primary-hover": "#ee5396",
    "button-primary-active": "#9f1853",
    "button-secondary": "#6f6f6f",
    "button-secondary-hover": "#5e5e5e",
    "link-primary": "#ff6eb3",
    "tag-background-blue": "#4a1942",
    "tag-color-blue": "#ffb3d9",
    "field-01": "#2d2d2d", // Input field background
    "layer-01": "#2d2d2d", // Tile background
    focus: "#ff6eb3",
    "text-primary": "#ffffff",
    "text-secondary": "#c6c6c6",
    "support-info": "#a855f7",
  }}
/>

<Stack gap={5}>
  <div>
    <Button>Save changes</Button>
    <Button kind="secondary">Cancel</Button>
  </div>

  <div>
    <Link href="#">View audit log</Link>
  </div>

  <div><Tag type="blue">Production</Tag></div>

  <TextInput labelText="Workspace name" placeholder="Enter workspace name..." />

  <Checkbox labelText="Enable two-factor authentication" />

  <Toggle labelText="Maintenance mode" />

  <Tile><p>Deployment pipeline — 2 builds queued</p></Tile>

  <InlineNotification
    kind="info"
    title="Sync complete:"
    subtitle="Your workspace data is up to date."
    hideCloseButton
    lowContrast
  />
</Stack>
