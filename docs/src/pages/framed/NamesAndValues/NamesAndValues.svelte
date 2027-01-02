<script>
  import {
    Button,
    Checkbox,
    createForm,
    createUnsavedChanges,
    DataTable,
    DescriptionList,
    DescriptionListItem,
    EmptyState,
    Heading,
    Modal,
    PasswordInput,
    queryParam,
    SaveBar,
    Section,
    Stack,
    Tag,
    Text,
    TextArea,
    TextInput,
    Toolbar,
    ToolbarContent,
    ToolbarSearch,
    Truncate,
    ValueChange,
  } from "carbon-components-svelte";
  import Add from "carbon-icons-svelte/lib/Add.svelte";
  import TrashCan from "carbon-icons-svelte/lib/TrashCan.svelte";
  import Undo from "carbon-icons-svelte/lib/Undo.svelte";
  import View from "carbon-icons-svelte/lib/View.svelte";
  import ViewOff from "carbon-icons-svelte/lib/ViewOff.svelte";
  import { onMount, tick } from "svelte";
  import {
    fetchSecret,
    fetchVariables,
    saveVariables,
  } from "../../../names-and-values-samples";

  /**
   * @typedef {import("../../../names-and-values-samples").Variable} Variable
   * @typedef {{ line: number, name: string, value: string, problem?: string }} Line
   */

  const NAME = /^[A-Z_][A-Z0-9_]*$/;
  const SECRET_NAME = /(^|_)(KEY|TOKEN|SECRET|PASSWORD)(_|$)/;
  const SHOW_MS = 30_000;

  const service = queryParam("service", { defaultValue: "meter-billing" });

  /**
   * What the server has.
   * @type {Record<string, Variable>}
   */
  let saved = {};
  /**
   * New variables, as they were added.
   * @type {Record<string, Variable>}
   */
  let added = {};
  let loading = true;
  let failed = false;
  /** Where somebody else saved another value. */
  let clashes = [];

  // Each variable is in a list, which the form counts as one change.
  const form = createForm({
    initialValues: /** @type {Record<string, Variable[] | undefined>} */ ({}),
    submit: send,
  });
  const { values, changes: unsaved, dirty, status } = form;

  const inLists = (variables) =>
    Object.fromEntries(
      Object.entries(variables).map(([name, variable]) => [name, [variable]]),
    );

  // The docs show this page in a frame, which shouldn't ask.
  const leaving = createUnsavedChanges({
    beforeUnload: typeof window !== "undefined" && window.self === window.top,
  });
  $: leaving.set("variables", $dirty);

  async function load() {
    loading = true;
    failed = false;
    try {
      saved = await fetchVariables($service);
      form.reset(inLists(saved));
    } catch {
      failed = true;
    }
    loading = false;
  }

  // The table

  $: rows = rowsOf(saved, added, $values);
  /** @type {Record<string, Record<string, any>>} */
  let changes = {};
  $: changes = changesOf($values, saved, added);
  $: take(changes);

  function rowsOf(saved, added, values) {
    const all = { ...added, ...saved };
    return Object.keys(all)
      .filter((name) => saved[name] || values[name])
      .map((name) => ({
        ...all[name],
        id: name,
        name,
        value: all[name].isSecret ? false : all[name].value,
        isNew: !saved[name],
        isDeleted: !values[name],
      }))
      .sort((a, b) => b.isNew - a.isNew || (a.name < b.name ? -1 : 1));
  }

  /** What is new in a variable. */
  function fieldsOf(from, to) {
    /** @type {{ value?: string, note?: string }} */
    const fields = {};
    if (to.value !== from?.value) fields.value = to.value;
    if (to.note !== (from?.note ?? "")) fields.note = to.note;
    return fields;
  }

  function changesOf(values, saved, added) {
    return Object.fromEntries(
      Object.entries(values)
        .filter(([, draft]) => draft)
        .map(([name, [draft]]) => [
          name,
          fieldsOf(saved[name] ?? added[name], draft),
        ])
        .filter(([, fields]) => Object.keys(fields).length > 0),
    );
  }

  /** What people change in the table goes to the form. */
  function take(changes) {
    for (const [name, draft] of Object.entries($values)) {
      const from = saved[name] ?? added[name];
      if (!draft || !from) continue;
      const fields = fieldsOf(draft[0], { ...from, ...changes[name] });
      if (Object.keys(fields).length > 0) {
        form.setValue(name, [{ ...draft[0], ...fields }]);
      }
    }
  }

  let searchText = "";
  const find = (row, text) =>
    [row.name, row.isSecret ? "" : row.value, row.note].some((value) =>
      value.toLowerCase().includes(String(text).trim().toLowerCase()),
    );

  let width = 0;
  $: isTight = width > 0 && width < 960;
  $: headers = [
    { key: "name", value: "Name", width: isTight ? "13rem" : "15rem" },
    {
      key: "value",
      value: "Value",
      editable: /** @type {const} */ (true),
      // Screen readers hear it in "Changed, was hidden".
      display: (value) => (value === false ? "hidden" : value),
    },
    {
      key: "note",
      value: "Note",
      width: isTight ? "9rem" : "13rem",
      editable: /** @type {const} */ ("text"),
    },
    ...(isTight ? [] : [{ key: "at", value: "Changed", width: "9rem" }]),
    {
      key: "action",
      value: "Delete",
      empty: /** @type {const} */ (true),
      width: "4rem",
    },
  ];
  $: isNarrow = width > 0 && width < 672;
  const day = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });

  const count = (n) => `${n} ${n === 1 ? "variable" : "variables"}`;

  /** What is easy to miss in a value. */
  function remark(value) {
    if (value === "") return "Empty";
    const starts = /^\s/.test(value);
    const ends = /\s$/.test(value);
    if (starts && ends) return "Starts and ends with a space";
    if (starts) return "Starts with a space";
    if (ends) return "Ends with a space";
    const { length } = value.split("\n");
    return length > 1 ? `${length} lines` : "";
  }

  /** @type {HTMLElement | null} */
  let pageRef = null;
  /** @type {HTMLButtonElement | null} */
  let addRef = null;

  async function toggleDelete({ id, isNew, isDeleted }) {
    hide();
    const index = rows.findIndex((row) => row.id === id);
    if (isDeleted) form.undo(id);
    else form.setValue(id, undefined);
    if (!isNew) return;
    // The row is gone, and its button with it.
    await tick();
    const next = rows[Math.min(index, rows.length - 1)];
    const button = next && document.getElementById(`delete-${next.id}`);
    (button ?? addRef)?.focus();
  }

  // Secrets

  /** @type {{ name: string, value?: string, failed?: boolean } | null} */
  let shown = null;
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let showTimer;

  function hide() {
    clearTimeout(showTimer);
    shown = null;
  }

  async function show(name) {
    hide();
    const ask = { name };
    shown = ask;
    try {
      const value =
        $values[name]?.[0].value ?? (await fetchSecret($service, name));
      // Another one was asked for, or the page was left.
      if (shown !== ask) return;
      shown = { name, value };
      showTimer = setTimeout(hide, SHOW_MS);
    } catch {
      if (shown === ask) shown = { name, failed: true };
    }
  }

  // Add

  let adding = false;
  let text = "";
  let triedToAdd = false;
  /** @type {Record<string, boolean>} */
  let secretNames = {};
  $: found = adding ? whatLinesDo(readLines(text), $values, saved) : [];
  $: news = found.filter(({ kind }) => kind === "new");
  $: changed = found.filter(({ kind }) => kind === "change");
  $: addError =
    news.length + changed.length > 0
      ? ""
      : text.trim()
        ? "Nothing here is new"
        : "Paste at least one line";

  /**
   * Reads `NAME=value` lines, with comments, `export`, and quotes around a
   * value of several lines.
   * @param {string} text
   */
  function readLines(text) {
    const lines = text.split(/\r\n|\r|\n/);
    /** @type {Line[]} */
    const found = [];
    for (let i = 0; i < lines.length; i++) {
      const line = i + 1;
      const content = lines[i].trim().replace(/^export\s+/, "");
      if (content === "" || content.startsWith("#")) continue;
      const at = content.indexOf("=");
      const name = content.slice(0, Math.max(at, 0)).trim();
      const rest = content.slice(at + 1).trim();
      let value = rest.replace(/(^|\s)#.*$/, "").trim();
      let problem = "";
      if (at < 0) problem = "No = in this line";
      else if (!NAME.test(name))
        problem = "Use only A to Z, 0 to 9 and _ in a name";
      else if (/^["']/.test(rest)) {
        const quoted = [lines[i].slice(lines[i].indexOf("=") + 1).trimStart()]
          .concat(lines.slice(i + 1))
          .join("\n")
          .match(/^"((?:[^"\\]|\\[^])*)"(.*)|^'([^']*)'(.*)/);
        if (quoted) {
          const [all, double, afterDouble, single, afterSingle] = quoted;
          value =
            single ??
            double.replace(/\\([^])/g, (_, char) =>
              char === "n" ? "\n" : char,
            );
          if (/^\s*[^\s#]/.test(afterDouble ?? afterSingle)) {
            problem = "Text after the closing quote";
          }
          i += all.split("\n").length - 1;
        } else {
          problem = "The quote isn't closed";
        }
      }
      found.push({ line, name, value, problem });
    }
    return found;
  }

  /** @param {Line[]} lines */
  function whatLinesDo(lines, values, saved) {
    const lastLines = new Map(
      lines.filter((l) => !l.problem).map(({ name, line }) => [name, line]),
    );
    return lines
      .map((found) => {
        const { line, name, value, problem } = found;
        const last = lastLines.get(name);
        const draft = values[name]?.[0];
        const known = draft ?? saved[name];
        const row = { ...found, id: line, isSecret: Boolean(known?.isSecret) };
        if (problem) return { ...row, kind: "problem", does: problem };
        if (last !== line)
          return { ...row, kind: "twice", does: `Line ${last} counts` };
        if (!known) return { ...row, kind: "new", does: "New" };
        if (known.isSecret)
          return { ...row, kind: "change", does: "Replaces the secret" };
        if (draft?.value === value)
          return { ...row, kind: "same", does: "Same as now" };
        return { ...row, kind: "change", does: "Changes" };
      })
      .sort(
        (a, b) =>
          Number(b.kind === "problem") - Number(a.kind === "problem") ||
          a.line - b.line,
      );
  }

  const isSecret = ({ kind, name, isSecret }, secretNames) =>
    kind === "new" ? (secretNames[name] ?? SECRET_NAME.test(name)) : isSecret;

  function startAdding() {
    hide();
    triedToAdd = false;
    adding = true;
  }

  function add() {
    triedToAdd = true;
    if (addError) return;
    const fresh = Object.fromEntries(
      news.map((row) => [
        row.name,
        {
          value: row.value,
          isSecret: isSecret(row, secretNames),
          note: "",
          by: "",
          at: "",
        },
      ]),
    );
    added = { ...added, ...fresh };
    for (const { name, value } of [...news, ...changed]) {
      const known = $values[name]?.[0] ?? saved[name] ?? fresh[name];
      form.setValue(name, [{ ...known, value }]);
    }
    adding = false;
  }

  function forgetText() {
    text = "";
    secretNames = {};
  }

  // Save

  let checking = false;
  /** The changes that were checked last. */
  let checked = null;
  $: open = clashes.filter((name) =>
    $unsaved.some((change) => change.name === name),
  );

  $: failedText = failedTextOf(clashes.length);

  // A new function for each number, so that the bar writes the text again.
  const failedTextOf = (clashCount) => (error) => {
    if (error.message !== "clash") {
      return "Not saved. Your changes are still here.";
    }
    return clashCount > 0
      ? `Not saved. Somebody else changed ${count(clashCount)} too.`
      : "Not saved yet.";
  };

  const changeCount = (n) => `${n} ${n === 1 ? "change" : "changes"}`;

  function check() {
    hide();
    if (open.length > 0) focusClash();
    else if ($status === "failed" && checked === $unsaved) save();
    else checking = true;
  }

  async function save() {
    checking = false;
    checked = $unsaved;
    clashes = [];
    if (!(await form.submit())) {
      if (clashes.length > 0) focusClash();
      return;
    }
    added = {};
    follow(latest);
  }

  /** @type {Record<string, Variable> | undefined} */
  let latest;

  /** Takes what the server has now. What people changed here stays. */
  function follow(variables) {
    saved = variables;
    form.merge(inLists(saved));
  }

  /** @param {Record<string, Variable[] | undefined>} values */
  async function send(values) {
    const edits = $unsaved.map(({ name }) => {
      const draft = values[name]?.[0];
      return {
        name,
        from: saved[name]?.at,
        isSecret: Boolean((draft ?? saved[name]).isSecret),
        fields: draft && fieldsOf(saved[name], draft),
      };
    });
    const answer = await saveVariables($service, edits);
    latest = answer.variables;
    if (answer.clashes.length === 0) return;
    follow(answer.variables);
    for (const { name, fields } of edits) {
      // Only what was changed here, on top of what is saved now.
      if (fields && saved[name]) {
        form.setValue(name, [{ ...saved[name], ...fields }]);
      }
    }
    ({ clashes } = answer);
    throw new Error("clash");
  }

  async function focusClash() {
    await tick();
    const next = open[0]
      ? document.getElementById(`mine-${open[0]}`)
      : $dirty && pageRef?.querySelector("button[type=submit]");
    (next || addRef)?.focus();
  }

  function settle(name, isMine) {
    if (!isMine) form.undo(name);
    clashes = clashes.filter((clash) => clash !== name);
    focusClash();
  }

  function discard(event) {
    // The browser would also reset the search.
    event.preventDefault();
    form.reset();
    added = {};
    clashes = [];
  }

  onMount(() => {
    load();
    const hideWhenLeft = () => {
      if (document.hidden) hide();
    };
    document.addEventListener("visibilitychange", hideWhenLeft);
    return () => {
      document.removeEventListener("visibilitychange", hideWhenLeft);
      hide();
    };
  });
</script>

<Section>
  <form
    bind:this={pageRef}
    bind:clientWidth={width}
    novalidate
    on:submit|preventDefault={check}
  >
    <Stack gap={6}>
      <Stack gap={2}>
        <Heading type="heading-04">{$service}</Heading>
        <Text color="secondary">
          Lanternfield Energy, production. A save restarts the service.
        </Text>
      </Stack>

      {#if failed}
        <EmptyState
          kind="error"
          size="sm"
          align="start"
          titleText="The variables weren't loaded"
          subtitleText="Try again, or come back later."
          retryText="Try again"
          on:retry={load}
        />
      {:else if !loading && rows.length === 0}
        <EmptyState
          size="sm"
          align="start"
          titleText="No variables yet"
          subtitleText="The service reads them when it starts."
        >
          <Button
            size="small"
            icon={Add}
            bind:ref={addRef}
            on:click={startAdding}
          >
            Add variables
          </Button>
        </EmptyState>
      {:else}
        <DataTable
          size="medium"
          stacked
          rowHeader="name"
          {loading}
          skeletonCount={8}
          {headers}
          {rows}
          nonEditableRowIds={rows
            .filter(({ id, isDeleted }) => isDeleted || open.includes(id))
            .map(({ id }) => id)}
          bind:changes
        >
          <Toolbar>
            <ToolbarContent>
              <ToolbarSearch
                persistent
                labelText="Find a name or a value"
                placeholder="Find a name or a value"
                bind:value={searchText}
                shouldFilterRows={find}
              />
              <Button icon={Add} bind:ref={addRef} on:click={startAdding}>
                Add
              </Button>
            </ToolbarContent>
          </Toolbar>
          <svelte:fragment slot="cell" let:row let:cell>
            {#if cell.key === "name"}
              <span class="name">
                <code dir="ltr">{row.name}</code>
                {#if row.isDeleted}
                  <Tag size="sm" type="red">Deleted</Tag>
                {:else if row.isNew}
                  <Tag size="sm" type="blue">New</Tag>
                {/if}
              </span>
            {:else if cell.key === "value"}
              {@const isShown = shown?.name === row.id && !shown.failed}
              {@const value = row.isSecret
                ? isShown
                  ? shown?.value
                  : undefined
                : cell.value}
              <span class="value">
                {#if value !== undefined}
                  <span class="line code">
                    <Truncate tag="span" reveal="tooltip" dir="ltr">
                      {value}
                    </Truncate>
                  </span>
                  {#if remark(value)}<small>{remark(value)}</small>{/if}
                  {#if open.includes(row.id)}<small>Yours</small>{/if}
                {:else}
                  <span class="line">
                    <span aria-hidden="true">••••••••</span>
                    <span class="bx--visually-hidden">Hidden</span>
                    {#if shown?.failed && shown.name === row.id}
                      <small role="status">Not loaded. Try again.</small>
                    {/if}
                  </span>
                {/if}
                {#if row.isSecret && !row.isDeleted}
                  <Button
                    kind="ghost"
                    size="small"
                    icon={isShown ? ViewOff : View}
                    iconDescription="{isShown ? 'Hide' : 'Show'} {row.name}"
                    tooltipPosition="left"
                    on:click={() => (isShown ? hide() : show(row.id))}
                  />
                {/if}
              </span>
              {#if open.includes(row.id)}
                <div class="clash">
                  <p>
                    <bdi>
                      {saved[row.id].by} saved
                      {#if row.isSecret}
                        a new secret.
                      {:else}
                        <code dir="ltr">{saved[row.id].value || "nothing"}</code
                        >.
                      {/if}
                    </bdi>
                  </p>
                  <Button
                    kind="secondary"
                    size="small"
                    id="mine-{row.id}"
                    on:click={() => settle(row.id, true)}
                  >
                    Keep mine
                  </Button>
                  <Button
                    kind="secondary"
                    size="small"
                    on:click={() => settle(row.id, false)}
                  >
                    Take theirs
                  </Button>
                </div>
              {/if}
            {:else if cell.key === "at"}
              {#if row.at}
                <span class="by">
                  {day.format(new Date(row.at))}
                  <small>{row.by}</small>
                </span>
              {/if}
            {:else if cell.key === "action"}
              <Button
                kind="ghost"
                size="small"
                id="delete-{row.id}"
                icon={row.isDeleted ? Undo : TrashCan}
                iconDescription={row.isDeleted
                  ? `Keep ${row.name}`
                  : `Delete ${row.name}`}
                tooltipPosition="left"
                on:click={() => toggleDelete(row)}
              />
            {:else}
              {cell.value}
            {/if}
          </svelte:fragment>
          <svelte:fragment
            slot="editCell"
            let:row
            let:cell
            let:size
            let:labelText
            let:set
          >
            <span class="field"
              >{#if row.isSecret}
                <PasswordInput
                  hideLabel
                  {size}
                  {labelText}
                  value={cell.value || ""}
                  placeholder="New value"
                  autocomplete="new-password"
                  showPasswordLabel="Show value"
                  hidePasswordLabel="Hide value"
                  on:input={({ currentTarget }) =>
                    set(currentTarget.value || false)}
                />
              {:else if cell.value.includes("\n")}
                <TextArea
                  hideLabel
                  rows={3}
                  {labelText}
                  value={cell.value}
                  dir="ltr"
                  spellcheck="false"
                  on:input={({ currentTarget }) => set(currentTarget.value)}
                />
              {:else}
                <TextInput
                  hideLabel
                  {size}
                  {labelText}
                  value={cell.value}
                  dir="ltr"
                  autocomplete="off"
                  spellcheck="false"
                  on:input={({ detail }) => set(detail ?? "")}
                />
              {/if}</span
            >
          </svelte:fragment>
          <EmptyState
            slot="noResults"
            size="sm"
            titleText="No variable with “{searchText}”"
            subtitleText="Secret values aren't searched."
          />
        </DataTable>
      {/if}
    </Stack>

    <SaveBar
      {form}
      saveText="Check and save"
      retryText={checked === $unsaved ? "Try again" : "Check and save"}
      formatValue={(variable, name) => {
        const draft = variable?.[0];
        if ((draft ?? saved[name])?.isSecret) return null;
        return draft ? remark(draft.value) || draft.value : "nothing";
      }}
      {failedText}
      returnFocusTo={() => addRef}
      on:discard={discard}
    />
  </form>
</Section>

<Modal
  bind:open={adding}
  lazy
  hasForm
  modalLabel={$service}
  modalHeading="Add variables"
  primaryButtonText={[
    news.length > 0 && `Add ${news.length}`,
    changed.length > 0 &&
      `${news.length > 0 ? "change" : "Change"} ${changed.length}`,
  ]
    .filter(Boolean)
    .join(", ") || "Add"}
  secondaryButtonText="Cancel"
  on:click:button--secondary={() => (adding = false)}
  on:submit={add}
  on:close={forgetText}
>
  <Stack gap={6}>
    <div class="field">
      <TextArea
        data-modal-primary-focus
        labelText="Names and values"
        helperText="One for each line, as in an .env file"
        placeholder="NAME=value"
        rows={6}
        dir="ltr"
        spellcheck="false"
        autocomplete="off"
        bind:value={text}
        invalid={triedToAdd && addError !== ""}
        invalidText={addError}
      />
    </div>
    {#if found.length > 0}
      <DataTable
        size="short"
        rowHeader="line"
        headers={[
          { key: "line", value: "Line", width: "4rem" },
          {
            key: "does",
            value: "What it does",
            width: "12rem",
            columnHidden: isNarrow,
          },
          { key: "name", value: isNarrow ? "What it does" : "Name" },
          { key: "isSecret", value: "Secret", width: "5rem" },
        ]}
        rows={found}
      >
        <svelte:fragment slot="cell" let:row let:cell>
          {#if cell.key === "does"}
            {row.does}
            {#if row.kind === "problem"}<div><small>Left out</small></div>{/if}
          {:else if cell.key === "name"}
            <code dir="ltr">{row.name}</code>
            {#if row.kind !== "problem" && remark(row.value)}
              <small>{remark(row.value)}</small>
            {/if}
            {#if isNarrow}
              <div>{row.does}{row.kind === "problem" ? ". Left out" : ""}</div>
            {/if}
          {:else if cell.key === "isSecret"}
            {#if row.kind === "new"}
              <Checkbox
                hideLabel
                labelText="{row.name} is a secret"
                checked={isSecret(row, secretNames)}
                on:check={({ detail }) =>
                  (secretNames = { ...secretNames, [row.name]: detail })}
              />
            {:else if row.isSecret}
              Yes
            {/if}
          {:else}
            {cell.value}
          {/if}
        </svelte:fragment>
      </DataTable>
    {/if}
  </Stack>
</Modal>

<Modal
  bind:open={checking}
  lazy
  modalLabel={$service}
  modalHeading="Check {changeCount($unsaved.length)}"
  primaryButtonText="Save and restart"
  secondaryButtonText="Cancel"
  returnFocusTo={() => ($dirty ? null : addRef)}
  on:click:button--secondary={() => (checking = false)}
  on:submit={save}
>
  <DescriptionList dividers>
    {#each $unsaved as change (change.name)}
      {@const from = saved[change.name]}
      {@const to = change.value?.[0]}
      <DescriptionListItem>
        <span slot="term" class="name">
          <code dir="ltr">{change.name}</code>
          {#if !to}
            <Tag size="sm" type="red">Deleted</Tag>
          {:else if !from}
            <Tag size="sm" type="blue">New</Tag>
          {/if}
        </span>
        {#if !to}
          {#if !from.isSecret}<code dir="ltr">{from.value}</code>{/if}
        {:else}
          {#if to.value !== from?.value}
            <div>
              {#if to.isSecret}
                New value
              {:else if from}
                <span class="code" dir="ltr">
                  <ValueChange
                    from={from.value || "Empty"}
                    to={to.value || "Empty"}
                  />
                </span>
              {:else}
                <code dir="ltr">{to.value}</code>
              {/if}
              {#if remark(to.value) && (to.value || !from)}
                <small>{remark(to.value)}</small>
              {/if}
            </div>
          {/if}
          {#if to.note !== (from?.note ?? "")}
            <div>
              Note:
              {#if from?.note}
                <ValueChange from={from.note} to={to.note || "none"} />
              {:else}
                {to.note}
              {/if}
            </div>
          {/if}
        {/if}
      </DescriptionListItem>
    {/each}
  </DescriptionList>
</Modal>

<style>
  code,
  .code,
  .field :global(:is(input, textarea)) {
    font-family: "IBM Plex Mono", ui-monospace, monospace;
  }

  code,
  .code {
    overflow-wrap: anywhere;
  }

  small {
    color: var(--cds-text-secondary);
    font-size: 0.75rem;
    line-height: 1rem;
  }

  .name {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.25rem 0.5rem;
  }

  /* As wide as the column, not as the value. */
  .value {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    inline-size: 0;
    min-inline-size: 100%;
  }

  .value small {
    flex: none;
  }

  .line {
    display: grid;
    overflow: hidden;
    flex: 0 1 auto;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .clash {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem;
    padding-block: 0.5rem;
  }

  .clash p {
    flex: 1 0 100%;
    font-size: inherit;
    line-height: inherit;
  }

  .by {
    display: grid;
  }
</style>
