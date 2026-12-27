<script>
  import {
    Button,
    ButtonSet,
    InlineLoading,
    InlineNotification,
    PinCodeInput,
    Stack,
  } from "carbon-components-svelte";
  import { onMount } from "svelte";

  // For demo purposes only: NEVER perform local verification of OTP codes.
  const EXPECTED_CODE = "A1B2";
  const VERIFY_DELAY_MS = 400;

  let pinCodeInput;
  let verifyTimeout;
  let loading = false;
  let invalid = false;
  let verified = false;

  function clearVerificationState() {
    clearTimeout(verifyTimeout);
    loading = false;
    invalid = false;
    verified = false;
  }

  function handleComplete(event) {
    clearVerificationState();
    loading = true;

    verifyTimeout = setTimeout(() => {
      loading = false;
      verified = event.detail.value.toUpperCase() === EXPECTED_CODE;
      invalid = !verified;
    }, VERIFY_DELAY_MS);
  }

  onMount(() => () => clearTimeout(verifyTimeout));
</script>

<Stack gap={6}>
  <PinCodeInput
    bind:this={pinCodeInput}
    type="alphanumeric"
    uppercase
    count={EXPECTED_CODE.length}
    labelText="Invite code"
    helperText="Enter the code sent to your email (try {EXPECTED_CODE})"
    disabled={loading}
    {invalid}
    invalidText="The code you entered is incorrect"
    on:complete={handleComplete}
    on:change={clearVerificationState}
    on:clear={clearVerificationState}
  />

  {#if loading}
    <InlineLoading status="active" description="Verifying code..." />
  {:else if verified}
    <InlineNotification
      kind="success"
      title="Code verified"
      subtitle="Your invite code was accepted."
      hideCloseButton
      lowContrast
    />
  {/if}

  <ButtonSet>
    <Button
      kind="tertiary"
      disabled={!verified && !invalid}
      on:click={() => pinCodeInput.clear({ focus: true })}
    >
      Reset
    </Button>
  </ButtonSet>
</Stack>
