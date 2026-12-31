<script>
  import {
    ChangedField,
    PasswordInput,
    Stack,
    TextInput,
  } from "carbon-components-svelte";

  let costCenter = "4711-20";
  let password = "correct horse";
</script>

<Stack gap={7}>
  <ChangedField
    changed={costCenter !== ""}
    savedText=""
    labelText="Cost center"
    on:undo={() => (costCenter = "")}
  >
    <TextInput labelText="Cost center" bind:value={costCenter} />
  </ChangedField>
  <ChangedField
    changed={password !== ""}
    labelText="Password"
    on:undo={() => (password = "")}
  >
    <PasswordInput
      labelText="Password of the mailbox"
      placeholder="Unchanged"
      bind:value={password}
    />
  </ChangedField>
  <ChangedField changed readonly savedText="Lena Vogt">
    <TextInput labelText="Owner" readonly value="Priya Raman" />
  </ChangedField>
</Stack>
