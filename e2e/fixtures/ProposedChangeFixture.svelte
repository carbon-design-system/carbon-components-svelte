<script lang="ts">
  import {
    DataTable,
    DatePicker,
    DatePickerInput,
    Dropdown,
    MultiSelect,
    NumberInput,
    ProposedChange,
    TextArea,
    TextInput,
    Toggle,
  } from "carbon-components-svelte";

  const params = new URLSearchParams(location.search);
  const view = params.get("view");

  const states = [
    { title: "Proposed", props: {} },
    { title: "Chosen", props: { selected: true } },
    {
      title: "Unlike the others",
      props: { warn: true, warnText: "Two towns have this name" },
    },
    { title: "Accepted", props: { status: "accepted" as const } },
  ];

  const headers = [
    { key: "company", value: "Company" },
    { key: "town", value: "Town" },
    { key: "country", value: "Country" },
    { key: "phone", value: "Phone" },
  ] as const;
  const rows = [
    ["601", "Harlan Optik GmbH", "Köln", "DE", "+49 221 471 0"],
    ["604", "Veldkamp Bloemen B.V.", "Aalsmeer", "NL", "+31 297 39 21 10"],
    ["605", "Lenné Keramik GmbH", "Frankfurt (Oder)", "DE", "+49 335 680 20"],
    ["609", "Atelier Moreau SARL", "Grenoble", "FR", "+33 4 76 00 18 40"],
    ["618", "Kuusi Design Oy", "Tampere", "FI", "+358 3 214 0011"],
  ].map(([id, company, town, country, phone]) => ({
    id,
    company,
    town,
    country,
    phone,
  }));
  const today: Record<string, string> = {
    "601-company": "Harlan Optik Gmbh",
    "601-town": "Koeln",
    "604-country": "Netherlands",
    "604-phone": "0297 39 21 10",
    "605-town": "Frankfurt",
    "609-town": "GRENOBLE",
    "609-country": "France",
    "618-town": "Tammerfors",
    "618-country": "Finland",
  };
  let column = "town";
  let accepted: string[] = [];
</script>

<main dir={params.has("rtl") ? "rtl" : undefined}>
  {#if view === "table"}
    <DataTable {headers} {rows}>
      <svelte:fragment slot="cell" let:cell let:row>
        {@const from = today[`${row.id}-${cell.key}`]}
        {#if from}
          <ProposedChange
            pressable
            {from}
            status={accepted.includes(cell.key) ? "accepted" : "proposed"}
            selected={cell.key === column}
            warn={from === "Frankfurt"}
            warnText="Two towns have this name"
            on:click={() => {
              column = cell.key;
            }}>{cell.value}</ProposedChange
          >
        {:else}
          {cell.value}
        {/if}
      </svelte:fragment>
    </DataTable>
    <button
      type="button"
      on:click={() => {
        accepted = [...accepted, column];
      }}>Accept</button
    >
  {:else if view === "text"}
    <div class="bx--type-body-long-02" style="max-inline-size: 40rem">
      <p>
        Payments leave in files. The bank books on the same day what reaches it
        by <ProposedChange inline selected from="15:30">15:00</ProposedChange>.
      </p>
      <p>
        At <ProposedChange inline pressable from="14:30">14:00</ProposedChange>,
        look at what still waits for approval, and <ProposedChange
          inline
          from="move the rest to the next day"
          >move the rest to the next bank day and tell the customers</ProposedChange
        >. Then lock the file<ProposedChange inline from=" twice" />.
      </p>
      <br />
      <ProposedChange>Count the payments in the last file.</ProposedChange>
      <br />
      <ProposedChange
        fromPosition="none"
        from="Convert the statement before you load it."
      />
      <br />
      <p>Compare its last balance with the ledger.</p>
    </div>
  {:else}
    <div class="grid">
      {#each states as { title, props } (title)}
        <section aria-label={title}>
          <strong>{title}</strong>
          <ProposedChange
            {...props}
            from="15:30"
            fromPosition="none"
            let:describedby
          >
            <TextInput
              hideLabel
              labelText="{title}, cut-off"
              value="15:00"
              aria-describedby={describedby}
            />
          </ProposedChange>
          <ProposedChange {...props} from="15:30">
            <TextInput labelText="{title}, with a label" value="15:00" />
          </ProposedChange>
          <ProposedChange {...props} fromPosition="none">
            <Dropdown
              hideLabel
              labelText="{title}, format"
              selectedId="8"
              items={[{ id: "8", text: "camt.053.001.08" }]}
            />
          </ProposedChange>
          <ProposedChange {...props} fromPosition="none">
            <MultiSelect
              hideLabel
              labelText="{title}, banks"
              label="Banks"
              selectedIds={["a", "b"]}
              items={[
                { id: "a", text: "Nordbank" },
                { id: "b", text: "Sparkasse" },
              ]}
            />
          </ProposedChange>
          <ProposedChange {...props} fromPosition="none">
            <NumberInput
              hideLabel
              labelText="{title}, payments"
              value={10_000}
            />
          </ProposedChange>
          <ProposedChange {...props} fromPosition="none">
            <DatePicker datePickerType="single" value="01/01/2027">
              <DatePickerInput hideLabel labelText="{title}, from" />
            </DatePicker>
          </ProposedChange>
          <ProposedChange {...props} fromPosition="none">
            <Toggle hideLabel labelText="{title}, urgent" toggled size="sm" />
          </ProposedChange>
          <ProposedChange {...props} fromPosition="none">
            <TextArea
              hideLabel
              labelText="{title}, note"
              rows={2}
              value="Statements are ready at 07:00, in a new format."
            />
          </ProposedChange>
          <ProposedChange {...props} from="Frankfurt"
            >Frankfurt (Oder)</ProposedChange
          >
          <ProposedChange {...props} from="Frankfurt" fromPosition="end"
            >Frankfurt (Oder)</ProposedChange
          >
        </section>
      {/each}
    </div>
  {/if}
</main>

<style>
  main {
    padding: 1rem;
  }

  .grid {
    display: grid;
    gap: 2rem;
    grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr));
  }

  section {
    display: grid;
    align-content: start;
    gap: 1.25rem;
  }
</style>
