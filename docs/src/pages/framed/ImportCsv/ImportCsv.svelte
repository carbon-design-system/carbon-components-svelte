<script>
  import {
    Button,
    DataTable,
    downloadFile,
    FileField,
    Heading,
    InlineNotification,
    Pagination,
    ProgressBar,
    Section,
    Select,
    SelectItem,
    Stack,
    Stepper,
    Text,
    TextInput,
    toCsv,
  } from "carbon-components-svelte";
  import {
    exampleFile,
    parseCsv,
    sendRows,
    usedNumbers,
  } from "../../../import-samples";

  const fields = [
    { id: "number", label: "Number", required: true, like: /^no\.|number/i },
    { id: "name", label: "Name", required: true, like: /company|name/i },
    { id: "email", label: "Email", required: true, like: /mail/i },
    { id: "country", label: "Country", required: true, like: /country/i },
    { id: "days", label: "Pays after, in days", like: /days|terms/i },
  ];
  const steps = ["File", "Columns", "Check"];
  const pageSize = 50;

  // The names of the countries in two languages, for a better answer than "no".
  const codes = ["DE", "ES", "FR", "GB", "IT", "JP", "NO", "US"];
  const countryCodes = new Map(
    ["en", "de"].flatMap((locale) => {
      const names = new Intl.DisplayNames(locale, { type: "region" });
      return codes.map((code) => [names.of(code)?.toLowerCase(), code]);
    }),
  );

  const number = new Intl.NumberFormat("en-US");
  const count = (n, word) => `${number.format(n)} ${word}${n === 1 ? "" : "s"}`;
  const labelOf = (id) => fields.find((field) => field.id === id)?.label ?? "";

  let currentIndex = 0;
  let submitted = false;

  /** @type {File[]} */
  let files = [];
  let fileError = "";
  /** The file that `data` is from. */
  /** @type {File | undefined} */
  let readFrom;
  /** @type {{ head: string[]; rows: string[][] }} */
  let data = { head: [], rows: [] };
  /** The index of the file's column for each field, as text, or "". */
  /** @type {Record<string, string>} */
  let columns = {};
  let triedColumns = false;
  /** The columns that `mistakes` are from. */
  /** @type {Record<string, string>} */
  let checkedColumns = {};
  /** The suppliers that exist, by number. */
  /** @type {Map<string, string>} */
  let used = new Map();
  /** The row of each number that nobody has to correct. */
  /** @type {Map<string, number>} */
  let goodNumbers = new Map();
  /** A column that most of the values don't fit in, by field. */
  /** @type {Record<string, { column: string; text: string }>} */
  let misfits = {};
  let page = 1;
  /** Each wrong value of the file, and the value it probably should be. */
  /** @type {{ id: string; row: number; field: string; was: string; fix?: string }[]} */
  let mistakes = [];
  /** The corrected values by the id of the mistake. */
  /** @type {Record<string, string>} */
  let fixes = {};
  /** The rows that stay out. */
  /** @type {number[]} */
  let leftOut = [];
  /** How many rows are sent, while it runs. */
  /** @type {number | undefined} */
  let sent;
  /** The request that failed. */
  /** @type {"" | "check" | "import"} */
  let failed = "";
  let imported = 0;

  /**
   * What is wrong with a value, and the value it probably should be.
   * `firstRow` has the first row with a number.
   * @type {(field: string, value: string, row: number, firstRow: (number: string) => number | undefined) => undefined | { error: string; fix?: string }}
   */
  function check(field, value, row, firstRow) {
    if (!value) {
      return field === "days"
        ? undefined
        : { error: `Enter ${field === "email" ? "an" : "a"} ${field}` };
    }
    if (field === "number" && used.has(value)) {
      return { error: `In use by ${used.get(value)}` };
    }
    const first = field === "number" ? firstRow(value) : undefined;
    if (first !== undefined && first !== row) {
      return { error: `Also in line ${lineOf(first)}` };
    }
    if (field === "email" && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value)) {
      const joined = value.replace(/\s+/g, "");
      return {
        error: "This isn't an email address",
        fix: joined === value ? undefined : joined,
      };
    }
    if (field === "country" && !codes.includes(value)) {
      return {
        error: "Use two letters, such as DE",
        fix: countryCodes.get(value.toLowerCase()),
      };
    }
    if (field === "days" && !/^\d{1,3}$/.test(value)) {
      return {
        error: "Use a number",
        fix: /^(\d{1,3}) days$/.exec(value)?.[1],
      };
    }
  }

  // The first line has the names.
  const lineOf = (row) => row + 2;
  /** @type {(mistake: { field: string; was: string; fix?: string }) => string} */
  const groupOf = ({ field, was, fix }) => `${field} ${was} ${fix}`;
  const valueOf = (row, field, columns) =>
    data.rows[row][Number(columns[field])] ?? "";

  $: out = new Set(leftOut);
  $: correctedNumbers = new Map(
    mistakes
      .filter(({ field, row }) => field === "number" && !out.has(row))
      .map(({ id, was, row }) => /** @type {const} */ ([fixes[id] ?? was, row]))
      .reverse(),
  );
  // A corrected number gives way to one that was right from the start.
  $: firstRow = (number) =>
    out.has(goodNumbers.get(number))
      ? correctedNumbers.get(number)
      : (goodNumbers.get(number) ?? correctedNumbers.get(number));
  $: checked = mistakes.map((mistake) => {
    const value = fixes[mistake.id] ?? mistake.was;
    return {
      ...mistake,
      value,
      line: lineOf(mistake.row),
      name: valueOf(mistake.row, "name", columns) || "No name",
      isOut: out.has(mistake.row),
      problem: check(mistake.field, value, mistake.row, firstRow),
    };
  });
  $: open = checked.filter(({ isOut, problem }) => problem && !isOut);
  $: outRows = new Set([...leftOut, ...open.map(({ row }) => row)]);
  $: good = data.rows.length - outRows.size;
  // The same mistake in many rows takes one answer.
  $: groups = groupsOf(checked).filter(({ size }) => size > 1);
  $: groupIds = new Set(groups.map(({ id }) => id));
  $: choices = data.head.map((text, index) => ({ id: String(index), text }));
  $: unused = choices.filter(({ id }) => !Object.values(columns).includes(id));
  $: columnErrors = Object.fromEntries(
    fields.map(({ id, required }) => [
      id,
      required && !columns[id]
        ? "Choose a column"
        : misfits[id]?.column === columns[id] && misfits[id]?.text,
    ]),
  );
  $: columnRows = fields.map((field) => ({
    ...field,
    column: columns[field.id],
    first: data.rows
      .slice(0, 3)
      .map((values) => values[Number(columns[field.id] || Number.NaN)])
      .filter(Boolean)
      .join(", "),
  }));
  $: nextText = [
    "Continue",
    `Check ${count(data.rows.length, "row")}`,
    "Continue",
  ][currentIndex];

  /** @param {typeof checked} all */
  function groupsOf(all) {
    const byId = new Map();
    for (const mistake of all) {
      const { was, fix, value, isOut } = mistake;
      if (!fix) continue;
      const id = groupOf(mistake);
      const group = byId.get(id) ?? {
        id,
        was,
        fix,
        size: 0,
        wrong: [],
        changed: [],
      };
      byId.set(id, group);
      group.size += 1;
      if (value === was && !isOut) group.wrong.push(mistake);
      if (value === fix && !isOut) group.changed.push(mistake);
    }
    return [...byId.values()];
  }

  /** @type {(index: number) => boolean | Promise<boolean>} */
  function validate(index) {
    if (index === 0) return readFile();
    if (index === 1) return checkRows();
    return true;
  }

  async function readFile() {
    fileError = "";
    if (files.length === 0) {
      fileError = "Choose a CSV file";
      return false;
    }
    if (files[0] === readFrom) return true;
    data = parseCsv(await files[0].text());
    if (data.rows.length === 0) {
      fileError = "This file has no rows";
      return false;
    }
    columns = Object.fromEntries(
      fields.map(({ id, like }) => {
        const index = data.head.findIndex((name) => like.test(name));
        return [id, index === -1 ? "" : String(index)];
      }),
    );
    triedColumns = false;
    fixes = {};
    leftOut = [];
    checkedColumns = {};
    readFrom = files[0];
    return true;
  }

  /**
   * When most values of a column are wrong, the column is. A short list is
   * corrected by hand.
   * @param {typeof mistakes} found
   */
  function misfitsOf(found) {
    const total = data.rows.length;
    return Object.fromEntries(
      fields.flatMap(({ id }) => {
        const wrong = found.filter(({ field, fix }) => field === id && !fix);
        if (wrong.length <= pageSize || wrong.length <= total / 2) return [];
        const areUsed =
          id === "number" && wrong.every(({ was }) => used.has(was));
        const text = `${number.format(wrong.length)} of ${count(total, "value")} ${areUsed ? "are in use" : "don't fit"}`;
        return [[id, { column: columns[id], text }]];
      }),
    );
  }

  async function checkRows() {
    triedColumns = true;
    failed = "";
    if (fields.some(({ id, required }) => required && !columns[id])) {
      return false;
    }
    used = await usedNumbers();
    const firstRows = new Map();
    for (let row = data.rows.length - 1; row >= 0; row--) {
      firstRows.set(valueOf(row, "number", columns), row);
    }
    const found = fields
      .filter(({ id }) => columns[id])
      .flatMap(({ id: field }) =>
        data.rows.flatMap((_, row) => {
          const was = valueOf(row, field, columns);
          const problem = check(field, was, row, (number) =>
            firstRows.get(number),
          );
          return problem
            ? [{ id: `${row}-${field}`, row, field, was, fix: problem.fix }]
            : [];
        }),
      );
    misfits = misfitsOf(found);
    if (Object.keys(misfits).length > 0) return false;
    // A correction belongs to the column that the wrong value was in.
    fixes = Object.fromEntries(
      Object.entries(fixes).filter(([id]) => {
        const field = id.split("-")[1];
        return columns[field] === checkedColumns[field];
      }),
    );
    checkedColumns = { ...columns };
    mistakes = found.sort((a, b) => a.row - b.row);
    const wrongNumbers = new Set(
      mistakes.filter(({ field }) => field === "number").map(({ row }) => row),
    );
    goodNumbers = new Map(
      [...firstRows].filter(([, row]) => !wrongNumbers.has(row)),
    );
    page = 1;
    const wrongRows = new Set(mistakes.map(({ row }) => row));
    leftOut = leftOut.filter((row) => wrongRows.has(row));
    return true;
  }

  /** @type {(same: { id: string }[], value?: string) => void} */
  function change(same, value = "") {
    fixes = {
      ...fixes,
      ...Object.fromEntries(same.map(({ id }) => [id, value])),
    };
  }

  /** @type {(mistake: { field: string; fix?: string }) => string} */
  const suggestion = ({ field, fix }) =>
    field === "email" ? "Remove the space" : `Use ${fix}`;

  /** @type {(row: number) => void} */
  function toggle(row) {
    leftOut = leftOut.includes(row)
      ? leftOut.filter((other) => other !== row)
      : [...leftOut, row];
  }

  async function submit() {
    failed = "";
    const rows = data.rows.flatMap((_, row) =>
      outRows.has(row)
        ? []
        : [
            Object.fromEntries(
              fields.map(({ id }) => [
                id,
                fixes[`${row}-${id}`] ?? valueOf(row, id, columns),
              ]),
            ),
          ],
    );
    try {
      await sendRows(rows, (count) => {
        sent = count;
      });
      imported = rows.length;
    } finally {
      sent = undefined;
    }
  }

  function download() {
    const headers = [
      { key: "line", value: "Line" },
      { key: "why", value: "Why" },
      ...data.head.map((value, index) => ({ key: String(index), value })),
    ];
    /** @type {Map<number, string[]>} */
    const whys = new Map();
    for (const { row, problem } of checked) {
      whys.set(row, [...(whys.get(row) ?? []), problem?.error ?? "Left out"]);
    }
    const rows = [...outRows].map((row) => ({
      ...data.rows[row],
      line: lineOf(row),
      why: whys.get(row)?.join(", "),
    }));
    downloadFile(toCsv(headers, rows), "left-out.csv", "text/csv");
  }

  function restart() {
    files = [];
    readFrom = undefined;
    submitted = false;
    currentIndex = 0;
  }
</script>

<Section>
  <Stack gap={6}>
    <Heading type="heading-04">Import suppliers</Heading>
    <Stepper
      {steps}
      {validate}
      {submit}
      {nextText}
      validatingDescription={currentIndex === 0
        ? "Reading the file"
        : "Checking the rows"}
      submitText="Import {number.format(good)}{outRows.size > 0
        ? `, leave out ${number.format(outRows.size)}`
        : ''}"
      submittingDescription="Importing"
      nextDisabled={currentIndex === 2 && good === 0}
      bind:currentIndex
      bind:submitted
      on:validate:error={() => {
        failed = "check";
      }}
      on:submit:error={() => {
        failed = "import";
      }}
    >
      <Section>
        <Stack gap={6}>
          {#if submitted}
            <Heading type="heading-03">
              {count(imported, "supplier")} imported{outRows.size > 0
                ? `, ${number.format(outRows.size)} left out`
                : ""}
            </Heading>
            <Stack orientation="horizontal" gap={3} wrap="wrap">
              {#if outRows.size > 0}
                <Button size="field" kind="tertiary" on:click={download}>
                  Download {count(outRows.size, "row")}
                </Button>
              {/if}
              <Button size="field" kind="ghost" on:click={restart}>
                Import another file
              </Button>
            </Stack>
          {:else if currentIndex === 0}
            <div class="file">
              <Stack gap={3}>
                <FileField
                  required
                  labelText="Suppliers"
                  helperText="A CSV file up to 25 MB. Its first line has the names of the columns, in any order."
                  accept={[".csv"]}
                  maxFileSize={25_000_000}
                  invalid={fileError !== ""}
                  invalidText={fileError}
                  bind:files
                  on:change={() => {
                    fileError = "";
                  }}
                  on:rejected={() => {
                    fileError = "";
                  }}
                />
                <div>
                  <Button
                    kind="ghost"
                    size="small"
                    on:click={() => {
                      fileError = "";
                      files = [exampleFile()];
                    }}
                  >
                    Use the example file
                  </Button>
                </div>
              </Stack>
            </div>
          {:else if currentIndex === 1}
            <DataTable
              stacked
              size="medium"
              rowHeader="label"
              headers={[
                { key: "label", value: "Supplier" },
                { key: "column", value: "Column in the file" },
                { key: "first", value: "First values" },
              ]}
              rows={columnRows}
            >
              <svelte:fragment slot="cell" let:row let:cell>
                {#if cell.key === "label"}
                  {row.label}{row.required ? "" : " (optional)"}
                {:else if cell.key === "column"}
                  <Select
                    size="sm"
                    hideLabel
                    labelText="Column for {row.label}"
                    invalid={triedColumns && Boolean(columnErrors[row.id])}
                    invalidText={columnErrors[row.id] || ""}
                    bind:selected={columns[row.id]}
                  >
                    <SelectItem
                      value=""
                      text={row.required ? "Choose a column" : "Leave empty"}
                    />
                    {#each choices as { id, text } (id)}
                      <SelectItem value={id} {text} />
                    {/each}
                  </Select>
                {:else}
                  <Text wrap="break-word">{cell.value}</Text>
                {/if}
              </svelte:fragment>
            </DataTable>
            {#if unused.length > 0}
              <Text color="secondary"
                >Not imported: {unused.map(({ text }) => text).join(", ")}</Text
              >
            {/if}
            {#if failed === "check"}
              <InlineNotification
                lowContrast
                hideCloseButton
                title="The rows weren't checked"
                subtitle="Try again"
              />
            {/if}
          {:else}
            <Heading type="heading-03">
              {open.length > 0
                ? `${number.format(open.length)} ${open.length === 1 ? "value needs" : "values need"} you`
                : "Ready to import"}
            </Heading>
            {#if groups.length > 0}
              <div inert={sent !== undefined || undefined}>
                <Stack orientation="horizontal" gap={3} wrap="wrap">
                  {#each groups as { id, was, fix, wrong, changed } (id)}
                    {@const same = wrong.length > 0 ? wrong : changed}
                    <Button
                      size="small"
                      kind="tertiary"
                      disabled={same.length === 0}
                      on:click={() =>
                        change(same, wrong.length > 0 ? fix : was)}
                    >
                      {wrong.length > 0
                        ? `Change ${same.length} from ${was} to ${fix}`
                        : `Change ${same.length} back to ${was}`}
                    </Button>
                  {/each}
                </Stack>
              </div>
            {/if}
            {#if checked.length > 0}
              <div inert={sent !== undefined || undefined}>
                <DataTable
                  stacked
                  size="medium"
                  rowHeader="name"
                  headers={[
                    { key: "line", value: "Line", kind: "number" },
                    { key: "name", value: "Supplier" },
                    { key: "field", value: "Column" },
                    { key: "value", value: "Value", width: "22rem" },
                    { key: "isOut", empty: true, value: "Actions" },
                  ]}
                  rows={checked.slice((page - 1) * pageSize, page * pageSize)}
                >
                  <svelte:fragment slot="cell" let:row let:cell>
                    {#if cell.key === "field"}
                      {labelOf(row.field)}
                    {:else if cell.key === "value"}
                      <div class="value">
                        <TextInput
                          size="sm"
                          hideLabel
                          id="value-{row.id}"
                          labelText="{labelOf(row.field)}, line {row.line}"
                          value={row.value}
                          disabled={row.isOut}
                          invalid={Boolean(row.problem) && !row.isOut}
                          invalidText={row.problem?.error}
                          on:input={({ detail }) =>
                            change([row], String(detail ?? ""))}
                        />
                        {#if row.fix && !groupIds.has(groupOf(row))}
                          <Button
                            size="small"
                            kind="ghost"
                            disabled={row.isOut}
                            on:click={() =>
                              change(
                                [row],
                                row.value === row.was ? row.fix : row.was,
                              )}
                          >
                            {row.value === row.was ? suggestion(row) : "Undo"}
                          </Button>
                        {/if}
                      </div>
                    {:else if cell.key === "isOut"}
                      <Button
                        size="small"
                        kind="ghost"
                        aria-label="{row.isOut
                          ? 'Take in'
                          : 'Leave out'} line {row.line}"
                        on:click={() => toggle(row.row)}
                      >
                        {row.isOut ? "Take in" : "Leave out"}
                      </Button>
                    {:else}
                      {cell.value}
                    {/if}
                  </svelte:fragment>
                </DataTable>
                {#if checked.length > pageSize}
                  <Pagination
                    bind:page
                    {pageSize}
                    pageSizeInputDisabled
                    totalItems={checked.length}
                  />
                {/if}
              </div>
            {/if}
            {#if failed === "import"}
              <InlineNotification
                lowContrast
                hideCloseButton
                title="Nothing was imported"
                subtitle="Try again"
              />
            {/if}
            <div class="count">
              {#if sent !== undefined}
                <ProgressBar
                  size="sm"
                  labelText="{number.format(sent)} of {number.format(
                    good,
                  )} sent"
                  value={sent}
                  max={good}
                />
              {/if}
              <div role="status">
                {#if sent === undefined}
                  {number.format(good)} of {count(data.rows.length, "row")} can be
                  imported
                {/if}
              </div>
            </div>
          {/if}
        </Stack>
      </Section>
    </Stepper>
  </Stack>
</Section>

<style>
  .file {
    max-inline-size: 32rem;
  }

  /* As high as the progress bar that takes its place. */
  .count {
    min-block-size: 2rem;
    font-size: 0.875rem;
    line-height: 1.125rem;
  }

  .value {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
    gap: 0.5rem;
  }

  .value > :global(.bx--form-item) {
    flex: 1 1 12rem;
    /* With its error, so that a corrected row keeps its height. */
    min-block-size: 3.25rem;
  }
</style>
