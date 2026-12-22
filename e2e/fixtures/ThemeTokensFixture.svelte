<script lang="ts">
  import { TagInput, TextInput, Theme, Tile } from "carbon-components-svelte";

  const tokens = {
    "layer-01": "rgb(255, 0, 0)",
    "field-01": "rgb(0, 128, 0)",
    "text-placeholder": "rgb(0, 0, 255)",
  };
</script>

<Theme theme="white" {tokens} />

<Tile data-testid="tile">Tile</Tile>
<TextInput labelText="Field" placeholder="name@company.com" />
<TagInput labelText="Tags" placeholder="Add a tag" />
