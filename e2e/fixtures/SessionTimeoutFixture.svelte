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
  import { onMount } from "svelte";

  // `?expiresIn=ms` ends the session at a fixed time, as a token would.
  // `?channel=name` keeps pages apart, `?extend=fail` and `?extend=slow` change
  // the server's answer, and `?text=bare` leaves out what the app adds.
  const params = new URLSearchParams(location.search);
  const expiresIn = params.get("expiresIn");
  const bare = params.get("text") === "bare";
  const extend = params.get("extend");

  let log = [];
  const record = (entry) => (log = [...log, entry]);
  let password = "";
  let invalid = false;
  let loading = false;

  const inHalfAnHour = () => ({ expiresAt: Date.now() + 30 * 60_000 });
  const answers = {
    fail: () => Promise.reject(new Error("The server is down")),
    slow: () => new Promise((resolve) => setTimeout(resolve, 3000)),
  };

  const timer = createIdleTimer({
    ...(expiresIn
      ? { expiresAt: Date.now() + Number(expiresIn) }
      : { timeout: 30 * 60_000 }),
    crossTab: true,
    channelName: params.get("channel") ?? "e2e-idle-timer",
    heartbeat: false,
    onExtend: answers[extend] ?? (expiresIn ? inHalfAnHour : undefined),
    onWarn: () => record("warn"),
    onExpire: ({ reason, remote }) => record(`expire:${reason}:${remote}`),
  });

  window.__timer = timer;
  onMount(() => () => timer.stop());

  function signIn() {
    record("signin");
    invalid = password !== "right";
    if (invalid) return;
    password = "";
    timer.reset(expiresIn ? inHalfAnHour() : undefined);
  }
</script>

<main style:padding="2rem">
  <Stack gap={7}>
    <h1>New contract</h1>
    <TextInput labelText="Supplier" value="Rheinwerk Logistik GmbH" />
    <TextArea
      labelText="What was agreed"
      value="Rheinwerk moves parts between Hamburg, Leipzig and Verona."
    />
    <Button size="field">Create contract</Button>
    <p>Status: <span data-testid="status">{$timer.status}</span></p>
    <p>Log: <span data-testid="log">{log.join(",")}</span></p>
  </Stack>
</main>

<SessionTimeoutModal
  {timer}
  {loading}
  username={bare ? undefined : "ana.costa@harborenergy.example"}
  note={bare ? "" : "What you typed is kept either way."}
  endedNote={bare ? "" : "What you typed is still here."}
  on:extend={() => record("extend")}
  on:signout={() => record("signout")}
  on:signin={signIn}
  on:signin:other={() => record("other")}
>
  <svelte:fragment slot="signIn">
    {#if !bare}
      <PasswordInput
        labelText="Password"
        autocomplete="current-password"
        bind:value={password}
        {invalid}
        invalidText="This password is wrong."
      />
    {/if}
  </svelte:fragment>
</SessionTimeoutModal>
