<script>
  /** @restProps {span} */

  /**
   * Specify the name of the agent, for screen readers. Leave it out when
   * the name is written next to the avatar, so it isn't read twice.
   * @type {string | undefined}
   */
  export let name = undefined;

  /**
   * Specify which of the 35 creatures to draw, from 0 to 34. Give each
   * agent its own number and keep it with the agent.
   */
  export let creature = 0;

  /**
   * Specify the color, that of the person who answers for the agent.
   * Set to `"auto"` for the color that `owner` has in a `UserAvatar` with
   * `backgroundColor="auto"`. A paused agent is gray.
   * @type {"auto" | "red" | "magenta" | "purple" | "blue" | "cyan" | "teal" | "green" | "gray" | "cool-gray" | "warm-gray"}
   */
  export let backgroundColor = "gray";

  /**
   * Set to `"strong"` for a fill that stands further from the page, as in
   * `UserAvatar`.
   * @type {"default" | "strong"}
   */
  export let shade = "default";

  /**
   * Specify what the agent is doing. An idle or paused agent has its eyes
   * shut. An agent that asks, is stuck or is paused has a sign in the corner.
   * @type {"active" | "idle" | "asking" | "error" | "paused" | undefined}
   */
  export let status = undefined;

  /**
   * Specify the name of the person who answers for the agent.
   * @type {string | undefined}
   */
  export let owner = undefined;

  /**
   * Specify the size of the avatar.
   * Defaults to `"md"`, or to the `size` of a parent `UserAvatarGroup`.
   * @type {"xs" | "sm" | "md" | "lg" | "xl" | undefined}
   */
  export let size = undefined;

  /**
   * Specify the text screen readers hear for each `status`, after the name.
   * Return `""` to leave the status out.
   * @type {(status: "active" | "idle" | "asking" | "error" | "paused") => string}
   */
  export let statusText = (status) =>
    ({
      active: "at work",
      idle: "free",
      asking: "has a question",
      error: "stuck",
      paused: "stopped",
    })[status];

  /**
   * Specify the text screen readers hear for `owner`, after the status.
   * Return `""` to leave the owner out.
   * @type {(owner: string) => string}
   */
  export let ownerText = (owner) => `for ${owner}`;

  /**
   * Obtain a reference to the span element.
   * @bindable readonly
   * @type {null | HTMLSpanElement}
   */
  export let ref = null;

  import { getContext, onMount } from "svelte";
  import { readable } from "svelte/store";
  import BuiltinHelpFilled from "../icons/HelpFilled.svelte";
  import BuiltinPauseFilled from "../icons/PauseFilled.svelte";
  import BuiltinWarningAltFilled from "../icons/WarningAltFilled.svelte";
  import { getAvatarBackgroundColor } from "../utils/avatar-color.js";
  import { getIconContext } from "../utils/icon-context.js";
  import { uniqueId } from "../utils/unique-id.js";
  import { creaturePath } from "./creature-path.js";

  const {
    HelpFilled = BuiltinHelpFilled,
    PauseFilled = BuiltinPauseFilled,
    WarningAltFilled = BuiltinWarningAltFilled,
  } = getIconContext();

  const creatureSize = { xs: 10, sm: 15, md: 20, lg: 30, xl: 40 };

  /** @type {import("../UserAvatarGroup/UserAvatarGroup.svelte").CarbonUserAvatarGroupContext | undefined} */
  const group = getContext("carbon:UserAvatarGroup");
  const groupItems = group?.items ?? readable([]);
  const groupMax = group?.max ?? readable(0);
  const groupSize = group?.size ?? readable(undefined);
  const groupItemId = /** @type {string} */ (
    group ? uniqueId("caa") : undefined
  );
  // The place before the group knows its items: see `claimAvatar`.
  const claimed = group?.claimAvatar?.(name) ?? -1;

  if (group) {
    onMount(() => {
      group.register({
        id: groupItemId,
        name: name ?? "",
        node: ref ?? undefined,
      });
      return () => {
        group.unregister(groupItemId);
      };
    });
  }

  $: group?.updateName(groupItemId, name ?? "");
  $: groupIndex = $groupItems.findIndex((item) => item.id === groupItemId);
  $: place = groupIndex >= 0 ? groupIndex : claimed;
  $: groupOverflow = $groupMax > 0 && place >= $groupMax;

  $: resolvedSize = size ?? $groupSize ?? "md";
  $: small = resolvedSize === "xs" || resolvedSize === "sm";
  $: shut = status === "idle" || status === "paused";
  $: hue =
    status === "paused"
      ? "gray"
      : backgroundColor === "auto"
        ? getAvatarBackgroundColor(owner ?? name ?? "")
        : backgroundColor;
  $: fill = shade === "strong" && status !== "paused" ? `${hue}-strong` : hue;
  $: sign =
    status === "asking"
      ? HelpFilled
      : status === "error"
        ? WarningAltFilled
        : status === "paused"
          ? PauseFilled
          : undefined;
  $: signSize = resolvedSize === "md" ? 16 : 20;
  $: label =
    [name, status && statusText(status), owner && ownerText(owner)]
      .filter(Boolean)
      .join(", ") || undefined;
</script>

<span
  bind:this={ref}
  role={label ? "img" : undefined}
  aria-label={label}
  aria-hidden={label ? undefined : "true"}
  {...$$restProps}
  data-overflow={groupOverflow ? "true" : undefined}
  class:bx--agent-avatar={true}
  class:bx--agent-avatar--xs={resolvedSize === "xs"}
  class:bx--agent-avatar--sm={resolvedSize === "sm"}
  class:bx--agent-avatar--md={resolvedSize === "md"}
  class:bx--agent-avatar--lg={resolvedSize === "lg"}
  class:bx--agent-avatar--xl={resolvedSize === "xl"}
>
  <span class="bx--agent-avatar__face bx--user-avatar--{fill}">
    <svg
      viewBox="0 0 5 5"
      width={creatureSize[resolvedSize]}
      height={creatureSize[resolvedSize]}
      fill="currentColor"
      shape-rendering="crispEdges"
      aria-hidden="true"
    >
      <path d={creaturePath(creature, shut)} />
    </svg>
  </span>
  {#if sign}
    <span
      class:bx--agent-avatar__sign={true}
      class:bx--agent-avatar__sign--small={small}
      class:bx--agent-avatar__sign--asking={status === "asking"}
      class:bx--agent-avatar__sign--error={status === "error"}
      class:bx--agent-avatar__sign--paused={status === "paused"}
    >
      {#if !small}
        <!-- Twice: a stroke on the icon itself would cover its own fill. -->
        <svelte:component
          this={sign}
          size={signSize}
          class="bx--agent-avatar__rim"
        />
        <svelte:component this={sign} size={signSize} />
      {/if}
    </span>
  {/if}
</span>
