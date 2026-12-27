<script lang="ts">
  import ProposedChange from "carbon-components-svelte/ProposedChange/ProposedChange.svelte";
  import TextInput from "carbon-components-svelte/TextInput/TextInput.svelte";

  export let status: "proposed" | "accepted" | "dismissed" = "proposed";
  export let selected = false;
  export let warn = false;
  export let onClick = () => {};
</script>

<ProposedChange
  {status}
  {warn}
  from="15:30"
  warnText="Later than the others"
  let:describedby
>
  <TextInput labelText="Cut-off" value="15:00" aria-describedby={describedby} />
</ProposedChange>

<ProposedChange pressable {status} {selected} from="Koeln" on:click={onClick}
  >Köln</ProposedChange
>

<p>
  Lock the file<ProposedChange inline {status} from=" twice" />.
</p>
