<script lang="ts">
  import CodeEditor from "carbon-components-svelte/CodeEditor/CodeEditor.svelte";
  import FluidForm from "carbon-components-svelte/FluidForm/FluidForm.svelte";
  import Form from "carbon-components-svelte/Form/Form.svelte";
  import NumberInput from "carbon-components-svelte/NumberInput/NumberInput.svelte";
  import TagInput from "carbon-components-svelte/TagInput/TagInput.svelte";
  import TextArea from "carbon-components-svelte/TextArea/TextArea.svelte";
  import PasswordInput from "carbon-components-svelte/TextInput/PasswordInput.svelte";
  import TimePicker from "carbon-components-svelte/TimePicker/TimePicker.svelte";

  export let fluid = false;
  export let locale: string | undefined = undefined;
  export let port: number | null = null;
</script>

<svelte:component this={fluid ? FluidForm : Form} data-testid="form">
  <NumberInput
    required
    id="port"
    labelText="Port"
    allowEmpty
    {locale}
    bind:value={port}
  />
  <PasswordInput required id="key" labelText="API key" />
  <TextArea required id="why" labelText="Purpose" />
  <CodeEditor required id="rule" labelText="Rule" />
  <TimePicker required id="time" labelText="Start time" />
  <TagInput required id="hosts" labelText="Hosts" />
</svelte:component>
