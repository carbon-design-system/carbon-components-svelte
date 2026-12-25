<script lang="ts">
  import {
    Button,
    TagInput,
    TextInput,
    Theme,
    Tile,
  } from "carbon-components-svelte";

  const tokens = {
    "layer-01": "rgb(255, 0, 0)",
    "field-01": "rgb(0, 128, 0)",
    "text-placeholder": "rgb(0, 0, 255)",
    "button-primary": "rgb(255, 204, 0)",
    "button-primary-text": "rgb(22, 22, 22)",
  };
</script>

<Theme theme="white" {tokens} />

<Button>Create</Button>
<Button kind="danger">Delete</Button>
<Tile data-testid="tile">Tile</Tile>
<TextInput labelText="Field" placeholder="name@company.com" />
<TagInput labelText="Tags" placeholder="Add a tag" />
