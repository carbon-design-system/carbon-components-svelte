<script>
  import { Button } from "carbon-components-svelte";
  import { ThemeGrid } from "carbon-components-svelte/devtools";
  import Add from "carbon-icons-svelte/lib/Add.svelte";
  import TrashCan from "carbon-icons-svelte/lib/TrashCan.svelte";
</script>

<ThemeGrid
  themes={["white", "g10", "g90", "g100"]}
  surfaces={["background", "layer-01", "layer-02", "field-01"]}
  minWidth="10rem"
>
  <Button kind="ghost" size="small" icon={Add} iconDescription="Add" />
  <Button
    kind="danger-ghost"
    size="small"
    icon={TrashCan}
    iconDescription="Delete"
  />
</ThemeGrid>
