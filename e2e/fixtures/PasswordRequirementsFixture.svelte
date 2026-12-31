<script lang="ts">
  import {
    Button,
    Form,
    PasswordInput,
    PasswordRequirements,
    Stack,
  } from "carbon-components-svelte";

  const DIGIT = /\d/;
  const SYMBOL = /[^\p{L}\p{N}\s]/u;

  const requirements = [
    {
      id: "length",
      text: "At least 12 characters",
      need: "at least 12 characters",
      test: (password: string) => password.length >= 12,
    },
    {
      id: "number",
      text: "A number",
      need: "a number",
      test: (password: string) => DIGIT.test(password),
    },
    {
      id: "symbol",
      text: "A symbol, such as ! or %",
      need: "a symbol",
      test: (password: string) => SYMBOL.test(password),
    },
  ];
  const list = new Intl.ListFormat("en", { type: "conjunction" });

  let value = new URLSearchParams(location.search).get("value") ?? "";
  let unmet: typeof requirements = requirements;
  let submitted = false;

  $: invalid = submitted && unmet.length > 0;
</script>

<Form
  style="max-width: 20rem; padding: 1rem;"
  on:submit={(event) => {
    event.preventDefault();
    submitted = true;
  }}
>
  <Stack gap={5}>
    <PasswordInput
      labelText="Password"
      autocomplete="new-password"
      aria-describedby="needs"
      bind:value
      {invalid}
      invalidText="Use {list.format(unmet.map(({ need }) => need))}."
    />
    <PasswordRequirements
      id="needs"
      {value}
      {requirements}
      {invalid}
      bind:unmet
    />
    <Button type="submit">Create account</Button>
  </Stack>
</Form>
