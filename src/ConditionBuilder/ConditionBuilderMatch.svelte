<script>
  /**
   * Whether all items of a group have to hold, or any.
   * @event {{ match: "all" | "any" }} change
   */

  /** @type {"all" | "any"} */
  export let match;

  /** @type {string} */
  export let id;

  /** @type {import("./condition-model.js").ConditionSettings} */
  export let settings;

  import { createEventDispatcher } from "svelte";
  import Dropdown from "../Dropdown/Dropdown.svelte";

  const dispatch = createEventDispatcher();

  $: ({ translate, disabled, readonly } = settings);
  $: items = [
    { id: "all", text: translate("allOfThese", {}) },
    { id: "any", text: translate("anyOfThese", {}) },
  ];
</script>

<div class:bx--condition-builder__match={true}>
  <Dropdown
    {id}
    type="inline"
    size="md"
    hideLabel
    labelText={translate("conditionMatch", {})}
    {items}
    selectedId={match === "any" ? "any" : "all"}
    {disabled}
    {readonly}
    on:select={({ detail }) => dispatch("change", { match: detail.selectedId })}
  />
</div>
