<script>
  import {
    announce,
    Button,
    createForm,
    DescriptionList,
    DescriptionListItem,
    Dropdown,
    Form,
    FormSection,
    Heading,
    InlineNotification,
    NotificationActionButton,
    NumberInput,
    RadioButton,
    RadioButtonGroup,
    RadioTile,
    Section,
    SkeletonText,
    Stack,
    Text,
    TextInput,
    Tile,
    TileGroup,
    ValueChange,
  } from "carbon-components-svelte";
  import { onMount, tick } from "svelte";
  import {
    costsOf,
    createDatabase,
    fetchPrices,
    HOURS,
    regions,
    sizes,
    STORAGE,
    totalOf,
  } from "../../../cost-estimate-samples";

  const NAME = /^[a-z][a-z0-9-]*$/;
  const euros = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "EUR",
  });
  const signed = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "EUR",
    signDisplay: "always",
  });
  const and = new Intl.ListFormat("en-US");
  const money = (cents) => euros.format(cents / 100);

  /** @type {import("../../../cost-estimate-samples").Database} */
  const initialValues = {
    name: "",
    region: "frankfurt",
    size: "medium",
    storage: 200,
    copies: 0,
    backups: 7,
  };

  const form = createForm({
    initialValues,
    required: { name: "Enter a name for the database." },
    rules: {
      name: (value) =>
        value === "" || NAME.test(value)
          ? ""
          : "Start with a letter, then use lowercase letters, numbers and hyphens.",
      storage: (value) =>
        value !== null && value >= STORAGE.min && value <= STORAGE.max
          ? ""
          : `Enter ${STORAGE.min} to ${STORAGE.max.toLocaleString("en-US")} GB.`,
    },
    submit: create,
  });
  const name = form.field("name");
  const region = form.field("region");
  const size = form.field("size");
  const storage = form.field("storage");
  const copies = form.field("copies");
  const backups = form.field("backups");
  const { values, status } = form;

  // The prices

  /** @type {import("../../../cost-estimate-samples").Prices | undefined} */
  let prices;
  /** @type {import("../../../cost-estimate-samples").Budget | undefined} */
  let budget;
  /** @type {"loading" | "loaded" | "failed"} */
  let priceStatus = "loading";

  async function load() {
    priceStatus = "loading";
    try {
      ({ prices, budget } = await fetchPrices());
      priceStatus = "loaded";
    } catch {
      priceStatus = "failed";
    }
  }

  onMount(load);

  // The sum

  $: costs = prices && costsOf($values, prices);
  $: total = costs && totalOf(costs);
  $: missing = costs
    ? [
        costs.storage === null && "storage",
        costs.copies === null && "copies",
        costs.backups === null && "backups",
      ].filter(Boolean)
    : [];
  $: without = missing.length > 0 ? ` without ${and.format(missing)}` : "";
  $: left =
    budget && total !== undefined && missing.length === 0
      ? budget.free - total
      : undefined;
  $: isOver = left !== undefined && left < 0;

  /** What a choice adds to the first one of its field. */
  function extraOf(values, prices, field, value, first) {
    if (!prices || value === first) return "";
    const at = (value) => costsOf({ ...values, [field]: value }, prices);
    if (Object.values(at(value)).includes(null)) return "";
    const extra = totalOf(at(value)) - totalOf(at(first));
    return `, ${signed.format(extra / 100)} a month`;
  }

  $: extra = (field, value, first) =>
    extraOf($values, prices, field, value, first);

  // Said once, when the changes stop. Nothing is said when the page opens.
  $: say(
    total === undefined
      ? ""
      : `${money(total)} a month${without}${isOver ? `, ${money(-left)} over the budget` : ""}`,
  );
  let said = "";

  function say(text) {
    if (said && text && text !== said) {
      announce(text, { channel: "cost", debounce: 1000 });
    }
    said = text;
  }

  // The request

  /** The total before the server had another price. */
  let before;
  $: forgetBefore($values);

  function forgetBefore(_values) {
    before = undefined;
  }

  let hasFailed = false;
  /** @type {{ name: string, total: number, over: number } | undefined} */
  let created;
  /** @type {HTMLElement | null} */
  let doneRef = null;

  async function create(values) {
    const seen = total;
    const over = isOver ? -left : 0;
    hasFailed = false;
    const answer = await createDatabase(values, seen ?? null).catch((error) => {
      hasFailed = true;
      throw error;
    });
    if (answer.changed) {
      prices = answer.changed;
      before = seen;
      await tick();
      announce(
        `The price changed from ${money(before)} to ${money(total)} a month.`,
        { channel: "cost" },
      );
      throw new Error("price");
    }
    created = { name: values.name, total: answer.total, over };
    await tick();
    doneRef?.focus();
  }

  async function startOver() {
    created = undefined;
    form.reset(initialValues);
    await tick();
    document.getElementById($name.props.id)?.focus();
  }

  $: isSending = $status === "sending" || $status === "slow";

  // A panel that is higher than the window scrolls with the page.
  let panelHeight = 0;
  let windowHeight = 0;
  $: fits = panelHeight + 32 <= windowHeight;
</script>

<svelte:window bind:innerHeight={windowHeight} />

<Section>
  {#if created}
    <Stack gap={6}>
      <Stack gap={3}>
        <div bind:this={doneRef} tabindex="-1">
          <Heading type="heading-04">
            {created.over > 0
              ? `${budget?.approver} has to approve ${created.name}`
              : `${created.name} is being created`}
          </Heading>
        </div>
        <p>
          {money(created.total)} a month{created.over > 0
            ? `, ${money(created.over)} over the budget`
            : ""}.
          {created.over > 0
            ? "It is created as soon as it is approved."
            : "It is ready in about 5 minutes."}
        </p>
      </Stack>
      <div>
        <Button kind="tertiary" on:click={startOver}>Create another</Button>
      </div>
    </Stack>
  {:else}
    <Stack gap={6}>
      <Stack gap={2}>
        <Heading type="heading-04">New database</Heading>
        <Text color="secondary">Lanternfield Energy, Tariffs team</Text>
      </Stack>
      <Form actions={[form.node]}>
        <div class="page">
          <div class="fields">
            <FormSection>
              <TextInput
                labelText="Name"
                bind:value={$name.value}
                {...$name.props}
              />
              <Dropdown
                id={$region.props.id}
                labelText="Region"
                items={regions.map(({ id, text }) => ({
                  id,
                  text: text + extra("region", id, "frankfurt"),
                }))}
                bind:selectedId={$region.value}
              />
              <TileGroup
                legendText="Size"
                name="size"
                size="sm"
                bind:selected={$size.value}
              >
                {#each sizes as { id, text, detail } (id)}
                  <RadioTile value={id}>
                    <span class="size">
                      <span>
                        {text}
                        <Text tag="span" color="secondary">{detail}</Text>
                      </span>
                      {#if prices}
                        <bdi>
                          {money(
                            costsOf({ ...$values, size: id }, prices).size,
                          )} a month
                        </bdi>
                      {/if}
                    </span>
                  </RadioTile>
                {/each}
              </TileGroup>
              <NumberInput
                labelText="Storage"
                suffix="GB"
                step={10}
                allowEmpty
                helperText={prices
                  ? `€${prices[$region.value].storage} for a GB a month`
                  : ""}
                bind:value={$storage.value}
                {...$storage.props}
              />
              <RadioButtonGroup
                legendText="Copies in other zones"
                name="copies"
                orientation="vertical"
                bind:selected={$copies.value}
              >
                <RadioButton labelText="None" value={0} />
                <RadioButton
                  labelText="1 copy{extra('copies', 1, 0)}"
                  value={1}
                />
                <RadioButton
                  labelText="2 copies{extra('copies', 2, 0)}"
                  value={2}
                />
              </RadioButtonGroup>
              <RadioButtonGroup
                legendText="Keep backups for"
                name="backups"
                orientation="vertical"
                bind:selected={$backups.value}
              >
                <RadioButton labelText="7 days, included" value={7} />
                <RadioButton
                  labelText="30 days{extra('backups', 30, 7)}"
                  value={30}
                />
                <RadioButton
                  labelText="90 days{extra('backups', 90, 7)}"
                  value={90}
                />
              </RadioButtonGroup>
            </FormSection>
          </div>

          <div
            class="cost"
            class:sticky={fits}
            bind:clientHeight={panelHeight}
            role="group"
            aria-labelledby="cost-title"
          >
            <Tile>
              <Stack gap={5}>
                <Heading id="cost-title" type="heading-compact-02">Cost</Heading
                >
                {#if priceStatus === "loading"}
                  <SkeletonText paragraph lines={5} />
                {:else if costs && budget}
                  <DescriptionList layout="summary" gap={3}>
                    <DescriptionListItem
                      term="{sizes.find(({ id }) => id === $size.value)
                        ?.text} database"
                    >
                      {money(costs.size)}
                    </DescriptionListItem>
                    <DescriptionListItem
                      term={costs.storage === null
                        ? "Storage"
                        : `${$storage.value?.toLocaleString("en-US")} GB storage`}
                    >
                      {costs.storage === null ? "–" : money(costs.storage)}
                    </DescriptionListItem>
                    {#if $copies.value > 0}
                      <DescriptionListItem
                        term={$copies.value === 1 ? "1 copy" : "2 copies"}
                      >
                        {costs.copies === null ? "–" : money(costs.copies)}
                      </DescriptionListItem>
                    {/if}
                    <DescriptionListItem
                      term="Backups for {$backups.value} days"
                    >
                      {#if costs.backups === 0}
                        Included
                      {:else}
                        {costs.backups === null ? "–" : money(costs.backups)}
                      {/if}
                    </DescriptionListItem>
                    <DescriptionListItem term="Total a month" total>
                      {#if before === undefined}
                        {money(total)}{without}
                      {:else}
                        <ValueChange from={money(before)} to={money(total)} />
                      {/if}
                    </DescriptionListItem>
                  </DescriptionList>
                  {#if before !== undefined}
                    <p class="note">The price changed just now.</p>
                  {/if}
                  <Text type="label-01" color="secondary">
                    {#if !without}<bdi>{money(total / HOURS)} an hour.</bdi
                      >{/if}
                    A month is {HOURS} hours. Without VAT.
                  </Text>
                  <DescriptionList layout="summary">
                    <DescriptionListItem
                      term="Left of the {budget.team} budget"
                      divider
                    >
                      {#if left === undefined}
                        –
                      {:else if isOver}
                        {money(-left)} over
                      {:else}
                        {money(left)}
                      {/if}
                    </DescriptionListItem>
                  </DescriptionList>
                  {#if isOver}
                    <InlineNotification
                      kind="warning"
                      fullWidth
                      lowContrast
                      hideCloseButton
                      title="{budget.approver} has to approve it"
                    />
                  {/if}
                {:else}
                  <InlineNotification
                    kind="warning"
                    fullWidth
                    lowContrast
                    hideCloseButton
                    title="The prices weren't loaded"
                    subtitle="You can create the database, but not see what it costs."
                  >
                    <NotificationActionButton slot="actions" on:click={load}>
                      Try again
                    </NotificationActionButton>
                  </InlineNotification>
                {/if}
              </Stack>
            </Tile>
          </div>

          <div class="send">
            <Stack gap={5}>
              {#if hasFailed}
                <InlineNotification
                  lowContrast
                  hideCloseButton
                  title="The database wasn't created"
                  subtitle="Check your connection and try again."
                />
              {/if}
              <div>
                <Button
                  type="submit"
                  loading={isSending}
                  loadingDescription="Sending"
                >
                  {#if isOver}
                    Ask for approval
                  {:else if before !== undefined}
                    Create at the new price
                  {:else}
                    Create database
                  {/if}
                </Button>
              </div>
            </Stack>
          </div>
        </div>
      </Form>
    </Stack>
  {/if}
</Section>

<style>
  .page {
    display: grid;
    gap: 2rem;
  }

  .size {
    display: flex;
    flex-wrap: wrap;
    font-variant-numeric: tabular-nums;
    justify-content: space-between;
  }

  .note {
    font-size: 0.875rem;
    line-height: 1.125rem;
  }

  @media (min-width: 56rem) {
    .page {
      column-gap: 3rem;
      grid-template-columns: minmax(0, 36rem) 20rem;
    }

    .cost {
      align-self: start;
      grid-area: 1 / 2 / span 2;
    }

    .sticky {
      inset-block-start: 1rem;
      position: sticky;
    }
  }
</style>
