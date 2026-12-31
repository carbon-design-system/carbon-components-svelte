<script lang="ts">
  import FieldRepeater from "carbon-components-svelte/FieldRepeater/FieldRepeater.svelte";
  import TextInput from "carbon-components-svelte/TextInput/TextInput.svelte";
  import type { ComponentProps } from "svelte";

  type Person = { name: string };

  export let people: Person[] = [
    { name: "Lena" },
    { name: "Tomasz" },
    { name: "Ines" },
  ];
  export let config: Partial<ComponentProps<FieldRepeater<Person>>> = {};
  export let named = true;
  export let nested: boolean | "collapsible" = false;
  export let onAdd: (event: CustomEvent) => void = () => {};
  export let onRemove: (event: CustomEvent) => void = () => {};
</script>

<form data-testid="form" on:submit|preventDefault>
  <FieldRepeater
    bind:items={people}
    itemName="person"
    legendText="People"
    createItem={() => ({ name: "" })}
    nameOf={named ? (person) => person.name : undefined}
    {...config}
    on:add={onAdd}
    on:remove={onRemove}
    let:index
  >
    <TextInput labelText="Name" name="name" bind:value={people[index].name} />
    {#if nested}
      <FieldRepeater
        items={[{}, {}]}
        itemName="phone"
        collapsible={nested === "collapsible"}
      >
        <TextInput labelText="Phone" />
      </FieldRepeater>
    {/if}
    <svelte:fragment slot="empty">Nobody yet</svelte:fragment>
  </FieldRepeater>
</form>

<div data-testid="value">{people.map(({ name }) => name).join()}</div>
