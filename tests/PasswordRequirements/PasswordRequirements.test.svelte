<script lang="ts">
  import PasswordRequirements from "carbon-components-svelte/PasswordRequirements/PasswordRequirements.svelte";
  import type { ComponentProps } from "svelte";

  export let value = "";
  export let list: Partial<ComponentProps<PasswordRequirements>> = {};

  const requirements = [
    { id: "length", text: "At least 8 characters", test: isLong },
    { id: "number", text: "A number", test: hasNumber },
    { id: "space", text: "No spaces", test: hasNoSpace },
  ];
  let unmet: ComponentProps<PasswordRequirements>["unmet"];

  function isLong(password: string) {
    return password.length >= 8;
  }
  function hasNumber(password: string) {
    return /\d/.test(password);
  }
  function hasNoSpace(password: string) {
    return !password.includes(" ");
  }
</script>

<PasswordRequirements {value} {requirements} {...list} bind:unmet />
<p data-testid="unmet">{(unmet ?? []).map(({ id }) => id).join(" ")}</p>
