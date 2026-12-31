<script>
  import {
    Button,
    createIdleTimer,
    PasswordInput,
    SessionTimeoutModal,
    Stack,
    TextArea,
    TextInput,
  } from "carbon-components-svelte";

  let password = "";
  let invalid = false;
  let loading = false;

  const timer = createIdleTimer({ timeout: 30 * 60 * 1000 });

  // Stand-in for a request that signs in. Any password but "wrong" works.
  async function signIn() {
    loading = true;
    await new Promise((resolve) => setTimeout(resolve, 600));
    loading = false;
    invalid = !password || password === "wrong";
    if (invalid) return;
    password = "";
    timer.reset();
  }
</script>

<Stack gap={6}>
  <TextInput labelText="Supplier" value="Rheinwerk Logistik GmbH" />
  <TextArea
    labelText="What was agreed"
    value="Rheinwerk moves parts between Hamburg, Leipzig and Verona."
  />
  <!-- For this example only: 28 minutes pass at once. -->
  <Button
    kind="tertiary"
    on:click={() => timer.setExpiresAt(Date.now() + 2 * 60 * 1000)}
  >
    Go to the last two minutes
  </Button>
</Stack>

<SessionTimeoutModal
  {timer}
  {loading}
  username="ana.costa@harborenergy.example"
  note="What you typed is kept either way."
  endedNote="What you typed is still here."
  on:signin={signIn}
>
  <PasswordInput
    slot="signIn"
    labelText="Password"
    autocomplete="current-password"
    bind:value={password}
    {invalid}
    invalidText={password ? "This password is wrong." : "Enter your password."}
    on:input={() => (invalid = false)}
  />
</SessionTimeoutModal>
