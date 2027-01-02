<script>
  import {
    Accordion,
    AccordionItem,
    breakpointObserver,
    ChangedField,
    Checkbox,
    ConfirmModal,
    ContainedList,
    createForm,
    Dropdown,
    InlineNotification,
    Link,
    ListDetail,
    ListDetailItem,
    SaveBar,
    Search,
    Tab,
    TabContent,
    Tabs,
  } from "carbon-components-svelte";
  import { derived } from "svelte/store";
  import {
    conflicts,
    findSource,
    groups,
    savedRoles,
  } from "../../../role-samples";
  import CompareRoles from "./CompareRoles.svelte";

  const permissions = groups.flatMap((group) => group.permissions);
  const names = Object.fromEntries(
    permissions.map(({ id, name }) => [id, name]),
  );
  const isPhone = breakpointObserver().smallerThan("md");
  const listFormat = new Intl.ListFormat("en");

  let roles = savedRoles;
  let selectedId = "accountant";
  let query = "";
  let asking = false;
  let heading = null;
  let openGroups = { payments: true };

  // One form for each role, so that changes stay while another role is open.
  const forms = Object.fromEntries(
    savedRoles.map((role) => [
      role.id,
      createForm({
        initialValues: Object.fromEntries(
          permissions.map(({ id }) => [id, role.own.includes(id)]),
        ),
        submit: (values) => save(role.id, values),
      }),
    ]),
  );
  const changesByRole = derived(
    savedRoles.map(({ id }) => forms[id].changes),
    (lists) =>
      Object.fromEntries(
        lists.map((list, index) => [
          savedRoles[index].id,
          list.map(({ name }) => name),
        ]),
      ),
  );

  $: role = roles.find(({ id }) => id === selectedId) ?? roles[0];
  $: form = forms[role.id];
  $: values = form.values;
  $: changed = $changesByRole[role.id];

  $: base = roles.find(({ id }) => id === role.from);
  $: builtOn = roles.filter(
    ({ id }) => id !== role.id && buildsOn(roles, id, role.id),
  );
  $: inherited = new Map(
    permissions.flatMap(({ id }) => {
      const source = findSource(roles, role.from, id);
      return source ? [[id, source.name]] : [];
    }),
  );
  $: allowed = new Set(
    permissions
      .map(({ id }) => id)
      .filter((id) => inherited.has(id) || $values[id]),
  );

  $: shownGroups = groups
    .map((group) => ({ ...group, matches: findMatches(group, query) }))
    .filter(({ matches }) => matches.length > 0);

  // What saving does, for this role and for those that build on it.
  $: draft = roles.map((other) =>
    other.id === role.id ? { ...other, own: ownIn($values) } : other,
  );
  $: warnings = conflicts.flatMap((conflict) => {
    const newly = roles.filter(
      ({ id }) =>
        hasAll(draft, id, conflict.pair) && !hasAll(roles, id, conflict.pair),
    );
    if (newly.length === 0) return [];
    if (newly.includes(role)) return [{ ...conflict, subtitle: "" }];
    const others = listFormat.format(newly.map(({ name }) => name));
    return [
      {
        ...conflict,
        rowText: `${others} can now ${conflict.actions}.`,
        subtitle: others,
      },
    ];
  });
  $: effects = changed.map((id) => ({
    id,
    gained: allowed.has(id),
    roles: roles.filter(
      (other) =>
        Boolean(findSource(roles, other.id, id)) !==
        Boolean(findSource(draft, other.id, id)),
    ),
  }));
  $: affected = roles.filter((other) =>
    effects.some((effect) => effect.roles.includes(other)),
  );

  function ownIn(formValues) {
    return permissions.map(({ id }) => id).filter((id) => formValues[id]);
  }

  function hasAll(list, roleId, ids) {
    return ids.every((id) => findSource(list, roleId, id));
  }

  function buildsOn(list, id, target) {
    if (!id || id === target) return id === target;
    return buildsOn(list, list.find((other) => other.id === id)?.from, target);
  }

  function findMatches(group, text) {
    const wanted = text.trim().toLowerCase();
    return group.permissions.filter(({ name, note }) =>
      `${group.name} ${name} ${note}`.toLowerCase().includes(wanted),
    );
  }

  function countPeople(count) {
    return `${count} ${count === 1 ? "person" : "people"}`;
  }

  function sumPeople(list) {
    return list.reduce((sum, { people }) => sum + people, 0);
  }

  /** The number of the level, or -1 when the permissions fit none. */
  function findLevel(group, has) {
    return group.levels.findIndex((_, level) =>
      group.permissions.every(({ id }, index) => has.has(id) === index < level),
    );
  }

  /** The levels that keep what the other role gives. */
  function levelItems(group, given, level) {
    const lowest = group.permissions.findLastIndex(({ id }) => given.has(id));
    const items = group.levels
      .map((text, index) => ({ id: index, text, disabled: false }))
      .slice(lowest + 1);
    return level === -1
      ? [...items, { id: -1, text: "Custom", disabled: true }]
      : items;
  }

  function setLevel(group, level) {
    for (const [index, { id }] of group.permissions.entries()) {
      if (!inherited.has(id)) form.setValue(id, index < level);
    }
  }

  function requestSave() {
    if (affected.length > 0) asking = true;
    else form.submit();
  }

  async function save(id, formValues) {
    // DEMO ONLY: stands in for your request.
    await new Promise((resolve) => setTimeout(resolve, 600));
    roles = roles.map((other) =>
      other.id === id ? { ...other, own: ownIn(formValues) } : other,
    );
    // A role that now gets a permission from this one can't change it.
    for (const other of roles) {
      for (const name of $changesByRole[other.id]) {
        if (findSource(roles, other.from, name)) forms[other.id].undo(name);
      }
    }
  }
</script>

<Tabs>
  <Tab label="Roles" />
  <Tab label="Compare" />
  <svelte:fragment slot="content">
    <TabContent style="padding-inline: 0; padding-block-end: 0">
      <div class:fill={!$isPhone}>
        <ListDetail
          fill={!$isPhone}
          ids={roles.map(({ id }) => id)}
          bind:selectedId
          listText="Roles"
          detailText={role.name}
        >
          <ContainedList slot="list" labelText="Roles" hideLabel>
            {#each roles as { id, name, people } (id)}
              {@const count = $changesByRole[id].length}
              <ListDetailItem {id}>
                <span class="item">
                  {name}
                  <small class:changed={count > 0}>
                    {count > 0 ? `${count} changed` : countPeople(people)}
                  </small>
                </span>
              </ListDetailItem>
            {/each}
          </ContainedList>
          <svelte:fragment slot="detail">
            {#if selectedId}
              {#key role.id}
                <form use:form.node on:submit|preventDefault={requestSave}>
                  <h3 tabindex="-1" bind:this={heading}>{role.name}</h3>
                  <p class="about">
                    {countPeople(role.people)}.
                    {#if base}
                      Has everything from
                      <Link
                        inline
                        href="#{base.id}"
                        on:click={(event) => {
                          event.preventDefault();
                          selectedId = base.id;
                        }}>{base.name}</Link
                      >.
                    {/if}
                    {#if builtOn.length > 0}
                      {listFormat.format(builtOn.map(({ name }) => name))}
                      {builtOn.length === 1 ? "builds" : "build"} on it.
                    {/if}
                  </p>
                  <Search
                    size="lg"
                    labelText="Search permissions"
                    placeholder="Permission"
                    bind:value={query}
                  />
                  {#if shownGroups.length > 0}
                    <Accordion align="start">
                      {#each shownGroups as group (group.id)}
                        {@const level = findLevel(group, allowed)}
                        {@const count = group.permissions.filter(({ id }) =>
                          changed.includes(id),
                        ).length}
                        <AccordionItem
                          open={query.trim() !== "" ||
                            Boolean(openGroups[group.id])}
                          on:toggle={({ detail }) => {
                            if (query.trim() === "") {
                              openGroups[group.id] = detail.open;
                            }
                          }}
                        >
                          <span slot="title" class="title">
                            {group.name}
                            {#if count > 0}<small>{count} changed</small>{/if}
                          </span>
                          <Dropdown
                            slot="headingEnd"
                            type="inline"
                            size="sm"
                            hideLabel
                            labelText="{group.name}, level"
                            selectedId={level}
                            items={levelItems(group, inherited, level)}
                            on:select={({ detail }) =>
                              setLevel(group, detail.selectedId)}
                          />
                          <ul class="permissions">
                            {#each group.matches as { id, name, note } (id)}
                              {@const source = inherited.get(id)}
                              {@const isChanged = changed.includes(id)}
                              {@const warning = isChanged
                                ? warnings.find(({ pair }) => pair.includes(id))
                                : undefined}
                              <li>
                                <ChangedField
                                  changed={isChanged}
                                  savedText={$values[id] ? "off" : "on"}
                                  labelText={name}
                                  on:undo={() => form.undo(id)}
                                >
                                  <Checkbox
                                    noMargin
                                    labelText={name}
                                    helperText={source
                                      ? `${note} From ${source}.`
                                      : note}
                                    readonly={source !== undefined}
                                    checked={allowed.has(id)}
                                    warn={warning !== undefined}
                                    warnText={warning?.rowText}
                                    on:check={({ detail }) => {
                                      if (!source) form.setValue(id, detail);
                                    }}
                                  />
                                </ChangedField>
                              </li>
                            {/each}
                          </ul>
                        </AccordionItem>
                      {/each}
                    </Accordion>
                  {:else}
                    <p class="none">No permission matches “{query}”.</p>
                  {/if}
                  <SaveBar {form} labels={names} returnFocusTo={heading} />
                </form>
              {/key}
            {/if}
          </svelte:fragment>
        </ListDetail>
      </div>
    </TabContent>
    <TabContent style="padding-inline: 0">
      <CompareRoles {roles} />
    </TabContent>
  </svelte:fragment>
</Tabs>

<ConfirmModal
  bind:open={asking}
  size="sm"
  kind="warning"
  title="Change {role.name} for {countPeople(sumPeople(affected))}?"
  confirmText="Save"
  on:confirm={() => {
    asking = false;
    form.submit();
  }}
>
  {#each warnings as { title, subtitle } (title)}
    <InlineNotification
      kind="warning"
      lowContrast
      hideCloseButton
      {title}
      {subtitle}
      style="margin-block: 0; max-inline-size: none"
    />
  {/each}
  {#each [true, false] as gained (gained)}
    {@const list = effects.filter((effect) => effect.gained === gained)}
    {#if list.length > 0}
      <h4>{gained ? "They get" : "They lose"}</h4>
      <ul class="effects">
        {#each list as effect (effect.id)}
          <li>
            {names[effect.id]}
            <span>{countPeople(sumPeople(effect.roles))}</span>
          </li>
        {/each}
      </ul>
    {/if}
  {/each}
  <h4>Who</h4>
  <ul class="effects">
    {#each affected as { id, name, people } (id)}
      <li>{name}<span>{countPeople(people)}</span></li>
    {/each}
  </ul>
</ConfirmModal>

<style>
  /* The bar with "Save" stays in view: only the panes scroll. */
  .fill {
    block-size: calc(100dvh - 7.5rem);
    min-block-size: 24rem;
  }

  .item {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 1rem;
  }

  small {
    color: var(--cds-text-secondary);
    font-size: 0.75rem;
    font-variant-numeric: tabular-nums;
    line-height: 1.34;
    white-space: nowrap;
  }

  .changed {
    color: var(--cds-text-primary);
  }

  form {
    max-inline-size: 48rem;
  }

  h3 {
    font-size: 1.25rem;
    font-weight: 400;
    line-height: 1.4;
  }

  h3:focus {
    outline: none;
  }

  .about {
    margin-block: 0.25rem 1.5rem;
    color: var(--cds-text-secondary);
    font-size: 0.875rem;
    line-height: 1.42857;
  }

  form > :global(.bx--search) {
    margin-block-end: 1rem;
  }

  .title {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    column-gap: 0.75rem;
  }

  .permissions {
    padding-block-end: 0.5rem;
  }

  .permissions li + li {
    margin-block-start: 1.5rem;
  }

  .none {
    padding-block: 1rem;
    font-size: 0.875rem;
    line-height: 1.25rem;
  }

  h4 {
    margin-block: 1.5rem 0.5rem;
    font-size: 0.875rem;
    font-weight: 600;
    line-height: 1.28572;
  }

  .effects li {
    display: flex;
    justify-content: space-between;
    gap: 1rem;
    border-block-start: 1px solid var(--cds-border-subtle);
    font-size: 0.875rem;
    line-height: 1.28572;
    padding-block: 0.5rem;
  }

  .effects span {
    flex: none;
    color: var(--cds-text-secondary);
    font-variant-numeric: tabular-nums;
  }
</style>
