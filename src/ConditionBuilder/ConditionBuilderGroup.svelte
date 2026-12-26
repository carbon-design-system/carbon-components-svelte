<script>
  /**
   * The items of one group of `ConditionBuilder`, and the buttons that add to it.
   * @event {{ path: ConditionPath; item: import("./condition-model.js").Condition }} update
   * @event {{ path: ConditionPath; match: "all" | "any" }} match
   * @event {{ path: ConditionPath; kind: "condition" | "group"; event: MouseEvent; element: HTMLElement | null }} add
   * @event {{ path: ConditionPath; element: HTMLElement | null }} remove
   * @slot {{ condition: import("./condition-model.js").Condition; path: ConditionPath }} note
   */

  /** @typedef {import("./condition-model.js").ConditionPath} ConditionPath */

  /** @type {import("./condition-model.js").ConditionGroup} */
  export let group;

  /** @type {import("./condition-model.js").ItemKeys} */
  export let keys;

  /** @type {ConditionPath} */
  export let path = [];

  /**
   * Whether the group around this one needs all of its items, or any.
   * @type {"all" | "any"}
   */
  export let parentMatch = "all";

  /** @type {import("./condition-model.js").ConditionSettings} */
  export let settings;

  import { createEventDispatcher } from "svelte";
  import BuiltinAdd from "../icons/Add.svelte";
  import { getIconContext } from "../utils/icon-context.js";
  import ConditionBuilderCondition from "./ConditionBuilderCondition.svelte";
  // Svelte 5 takes no slot="note" fragment in svelte:self.
  import NestedGroup from "./ConditionBuilderGroup.svelte";
  import ConditionBuilderMatch from "./ConditionBuilderMatch.svelte";
  import { isGroup } from "./condition-model.js";

  const { Add = BuiltinAdd } = getIconContext();
  const dispatch = createEventDispatcher();

  /** @type {null | HTMLDivElement} */
  let ref = null;

  $: ({ translate, disabled, readonly } = settings);
  $: isRoot = path.length === 0;
  $: id = `${settings.id}-${keys.key}`;
  $: canNest = path.length + 1 < settings.maxDepth;

  /**
   * @param {MouseEvent} event
   * @param {"condition" | "group"} kind
   */
  function add(event, kind) {
    dispatch("add", { path, kind, event, element: ref });
  }
</script>

<div
  bind:this={ref}
  role={isRoot ? undefined : "group"}
  aria-label={isRoot
    ? undefined
    : translate("conditionGroup", {
        match: translate(
          group.match === "any" ? "anyOfThese" : "allOfThese",
          {},
        ),
      })}
  class:bx--condition-builder__group={!isRoot}
>
  {#if !isRoot}
    <div class:bx--condition-builder__header={true}>
      {#if path[path.length - 1] > 0}
        <span class:bx--condition-builder__joiner={true}
          >{translate(parentMatch === "any" ? "orGroup" : "andGroup", {})}</span
        >
      {/if}
      <ConditionBuilderMatch
        id="{id}-match"
        match={group.match}
        {settings}
        on:change={({ detail }) =>
          dispatch("match", { path, match: detail.match })}
      />
    </div>
  {/if}
  {#each group.items as item, index (keys.items?.[index]?.key ?? index)}
    {@const itemKeys = keys.items?.[index]}
    {#if itemKeys && isGroup(item)}
      <NestedGroup
        group={item}
        keys={itemKeys}
        path={[...path, index]}
        parentMatch={group.match}
        {settings}
        on:update
        on:match
        on:add
        on:remove
      >
        <svelte:fragment slot="note" let:condition let:path>
          <slot name="note" {condition} {path} />
        </svelte:fragment>
      </NestedGroup>
    {:else if itemKeys && !isGroup(item)}
      <ConditionBuilderCondition
        id="{settings.id}-{itemKeys.key}"
        condition={item}
        path={[...path, index]}
        {settings}
        on:update
        on:remove
      >
        <svelte:fragment slot="note" let:condition let:path>
          <slot name="note" {condition} {path} />
        </svelte:fragment>
      </ConditionBuilderCondition>
    {/if}
  {/each}
  {#if !readonly}
    <div class:bx--condition-builder__actions={true}>
      <button
        type="button"
        {disabled}
        aria-label={translate("addConditionDescription", {})}
        class:bx--condition-builder__add={true}
        on:click={(event) => add(event, "condition")}
      >
        <Add />{translate("addCondition", {})}
      </button>
      {#if canNest}
        <button
          type="button"
          {disabled}
          aria-label={translate("addConditionGroupDescription", {})}
          class:bx--condition-builder__add={true}
          on:click={(event) => add(event, "group")}
        >
          <Add />{translate("addConditionGroup", {})}
        </button>
      {/if}
    </div>
  {/if}
</div>
