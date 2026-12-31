<script>
  import {
    Button,
    createIdleTimer,
    SessionTimeoutModal,
  } from "carbon-components-svelte";

  let online = false;

  // Stand-in for a request that renews a token and returns its new end.
  async function renewToken() {
    await new Promise((resolve) => setTimeout(resolve, 600));
    if (!online) {
      online = true;
      throw new Error("No connection");
    }
    return { expiresAt: Date.now() + 10 * 60 * 1000 };
  }

  const timer = createIdleTimer({
    expiresAt: Date.now() + 10 * 60 * 1000,
    onExtend: renewToken,
  });
</script>

<!-- For this example only: 8 minutes pass at once, and the first try fails. -->
<Button
  kind="tertiary"
  on:click={() => {
    online = false;
    timer.setExpiresAt(Date.now() + 2 * 60 * 1000);
  }}
>
  Go to the last two minutes
</Button>

<SessionTimeoutModal
  {timer}
  username="a.costa@rheinwerk.example"
  signInText="Continue with Rheinwerk"
  on:signin={() => timer.reset({ expiresAt: Date.now() + 10 * 60 * 1000 })}
/>
