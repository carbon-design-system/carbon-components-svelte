<script>
  import {
    Box,
    breakpointObserver,
    Button,
    DescriptionList,
    DescriptionListItem,
    Form,
    Heading,
    NumberInput,
    ProgressIndicator,
    ProgressStep,
    Section,
    Select,
    SelectItem,
    Stack,
    Text,
    TextArea,
    Timeline,
  } from "carbon-components-svelte";
  import CheckmarkOutline from "carbon-icons-svelte/lib/CheckmarkOutline.svelte";
  import CircleDash from "carbon-icons-svelte/lib/CircleDash.svelte";
  import Incomplete from "carbon-icons-svelte/lib/Incomplete.svelte";
  import Undo from "carbon-icons-svelte/lib/Undo.svelte";
  import { tick } from "svelte";
  import {
    choices,
    events as sentEvents,
    steps,
    terms as sentTerms,
  } from "../../../approval-samples";

  /** @typedef {import("../../../approval-samples").ApprovalStep} Step */
  /** @typedef {import("../../../approval-samples").ApprovalEvent} Event */

  const isPhone = breakpointObserver().smallerThan("md");
  const names = {
    fee: "Yearly fee",
    payment: "Paid in",
    liability: "Liability",
  };

  const statusOf = {
    approved: "success",
    signed: "success",
    returned: "warning",
  };

  const list = new Intl.ListFormat("en-US");
  const day = (time) =>
    new Date(time).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
  const show = (value) =>
    typeof value === "number"
      ? value.toLocaleString("en-US", {
          style: "currency",
          currency: "EUR",
          maximumFractionDigits: 0,
        })
      : value;

  let terms = sentTerms;
  let events = sentEvents;
  /** Stands in for the account that is signed in. */
  let user = "Jonas Weber";

  /** @type {string | undefined} */
  let shownId;
  let asking = false;
  let reason = "";
  let draft = { ...terms };

  /** @type {HTMLElement} */
  let panel;
  /** @type {HTMLTextAreaElement | null} */
  let reasonRef = null;
  /** @type {HTMLButtonElement | null} */
  let askRef = null;

  /**
   * Who agreed to the terms of a step. An approval belongs to what the person
   * saw, so it ends when one of these terms changes, and only then.
   * @type {(step: Step, terms: import("../../../approval-samples").Terms, events: Event[]) => Event[]}
   */
  const agreed = (step, terms, events) =>
    events.filter(
      (event) =>
        event.stepId === step.id &&
        (event.kind === "approved" || event.kind === "signed") &&
        step.terms.every((term) => event.terms[term] === terms[term]),
    );

  $: sent = events.filter((event) => event.kind === "sent");
  $: last = events[events.length - 1];
  $: returned = last.kind === "returned" ? last : undefined;
  $: view = steps.map((step) => {
    const yes =
      step.id === "draft" ? sent.slice(-1) : agreed(step, terms, events);
    const isBack = returned?.stepId === step.id;
    const complete =
      step.id === "draft" ? !returned : yes.length === step.people.length;
    return {
      ...step,
      yes,
      isBack,
      complete,
      waitsFor: step.people.filter(
        (person) =>
          !complete &&
          (step.id === "draft" ||
            !yes.some((event) => event.person === person)),
      ),
    };
  });
  // The author has it again after a step sent it back.
  $: current = view.find((step) => !step.complete);
  $: currentIndex = current ? view.indexOf(current) : view.length;
  $: shown =
    view.find((step) => step.id === shownId) ??
    current ??
    view[view.length - 1];
  $: isMine = shown === current && shown.waitsFor.includes(user);
  $: before = sent[sent.length - 2]?.terms;
  $: again = view.filter(
    (step) =>
      step.id !== "draft" &&
      step.yes.length > 0 &&
      agreed(step, draft, events).length === 0,
  );

  /** @type {(step: (typeof view)[number]) => string} */
  function says(step) {
    if (step.isBack) return "Sent back";
    if (step.people.length > 1) {
      return `${step.yes.length} of ${step.people.length} signed`;
    }
    return step.complete
      ? `${step.people[0]}, ${day(step.yes[0].time)}`
      : step.people[0];
  }

  /** @type {(step: (typeof view)[number], now: typeof current) => typeof Undo} */
  function iconOf(step, now) {
    if (step.isBack) return Undo;
    if (step.complete) return CheckmarkOutline;
    return step === now ? Incomplete : CircleDash;
  }

  /** @type {(event: Event) => string} */
  function did({ kind, stepId, terms: seen }) {
    if (kind === "sent") {
      return `sent version ${sent.findIndex((event) => event.terms === seen) + 1}`;
    }
    if (kind === "returned") return "asked for a change";
    if (kind === "signed") return "signed";
    return `approved for ${steps.find((step) => step.id === stepId)?.label}`;
  }

  /** @type {(kind: Event["kind"]) => Promise<void>} */
  async function decide(kind) {
    if (kind === "sent") terms = { ...draft };
    events = [
      ...events,
      {
        id: events.length + 1,
        time: Date.now(),
        stepId: shown.id,
        person: user,
        kind,
        terms,
        reason: kind === "returned" ? reason : undefined,
      },
    ];
    asking = false;
    reason = "";
    draft = { ...terms };
    shownId = undefined;
    // The button that was pressed is gone.
    await tick();
    panel.querySelector("h2")?.focus();
  }

  async function ask() {
    asking = true;
    await tick();
    reasonRef?.focus();
  }

  async function cancel() {
    asking = false;
    await tick();
    askRef?.focus();
  }
</script>

<Section>
  <Stack gap={6}>
    <div class="head">
      <div>
        <Heading type="heading-04">Contract with Veltrane Logistics</Heading>
        <Text color="secondary">
          Version {sent.length},
          {current
            ? `waits for ${list.format(current.waitsFor)}`
            : "signed by everybody"}
        </Text>
      </div>
      <div class="user">
        <Select size="sm" labelText="Signed in as" bind:selected={user}>
          {#each steps as step (step.id)}
            {#each step.people as person (person)}
              <SelectItem value={person} text="{person}, {step.label}" />
            {/each}
          {/each}
        </Select>
      </div>
    </div>

    <Box border="subtle" borderSide="top">
      <ProgressIndicator
        flush
        vertical={$isPhone}
        {currentIndex}
        bind:shownId
        aria-label="Steps of the approval"
        statusText={(status) => (status === "invalid" ? "sent back" : "done")}
      >
        {#each view as step (step.id)}
          <ProgressStep
            id={step.id}
            label={step.label}
            secondaryLabel={says(step)}
            complete={step.complete}
            invalid={step.isBack}
          >
            <svelte:component this={iconOf(step, current)} slot="icon" />
          </ProgressStep>
        {/each}
      </ProgressIndicator>
    </Box>

    <div class="columns">
      <div bind:this={panel}>
        <Section>
          <Stack gap={5}>
            <Heading type="heading-03" tabindex={-1}>{shown.label}</Heading>
            <Text color="secondary">{shown.checks}</Text>
            {#if shown.isBack && returned}
              <Text>
                {returned.person} asked for a change on {day(returned.time)}: “{returned.reason}”
              </Text>
            {/if}
            {#each shown.yes as event (event.id)}
              <Text>
                {event.person}
                {did(event)} on {day(event.time)}
              </Text>
            {/each}

            {#if !isMine}
              {#if shown === current}
                <Text>
                  Waits for {list.format(shown.waitsFor)}
                </Text>
              {/if}
            {:else if shown.id === "draft"}
              {#if returned}
                <Text>{returned.person} asks: “{returned.reason}”</Text>
              {/if}
              <Form
                on:submit={(event) => {
                  event.preventDefault();
                  decide("sent");
                }}
              >
                <Stack gap={5}>
                  <NumberInput
                    labelText={names.fee}
                    locale="en-US"
                    currency="EUR"
                    formatOptions={{ maximumFractionDigits: 0 }}
                    step={1000}
                    min={0}
                    bind:value={draft.fee}
                  />
                  <Select
                    labelText={names.payment}
                    bind:selected={draft.payment}
                  >
                    {#each choices.payment as value (value)}
                      <SelectItem {value} />
                    {/each}
                  </Select>
                  <Select
                    labelText={names.liability}
                    bind:selected={draft.liability}
                  >
                    {#each choices.liability as value (value)}
                      <SelectItem {value} />
                    {/each}
                  </Select>
                  <div role="status">
                    <Text color="secondary">
                      {again.length > 0
                        ? `${list.format(again.map((step) => step.label))} ${again.length > 1 ? "have" : "has"} to approve again.`
                        : "The approvals so far stay."}
                    </Text>
                  </div>
                  <div>
                    <Button type="submit" size="field">
                      Send version {sent.length + 1}
                    </Button>
                  </div>
                </Stack>
              </Form>
            {:else if asking}
              <Form
                on:submit={(event) => {
                  event.preventDefault();
                  decide("returned");
                }}
              >
                <Stack gap={5}>
                  <TextArea
                    labelText="What has to change?"
                    helperText="Goes to {steps[0].people[0]}"
                    rows={3}
                    bind:value={reason}
                    bind:ref={reasonRef}
                  />
                  <Stack orientation="horizontal" gap={3}>
                    <Button type="submit" size="field" disabled={!reason.trim()}
                      >Send back</Button
                    >
                    <Button kind="ghost" size="field" on:click={cancel}
                      >Cancel</Button
                    >
                  </Stack>
                </Stack>
              </Form>
            {:else}
              <Stack orientation="horizontal" gap={3} wrap="wrap">
                {#if shown.id === "signature"}
                  <Button size="field" on:click={() => decide("signed")}
                    >Sign</Button
                  >
                {:else}
                  <Button size="field" on:click={() => decide("approved")}
                    >Approve</Button
                  >
                {/if}
                <Button
                  kind="tertiary"
                  size="field"
                  bind:ref={askRef}
                  on:click={ask}>Ask for a change</Button
                >
              </Stack>
            {/if}
          </Stack>
        </Section>
      </div>

      <Section>
        <Stack gap={7}>
          <Stack gap={5}>
            <Heading type="heading-03">Terms</Heading>
            <DescriptionList layout="horizontal">
              {#each Object.entries(names) as [term, name] (term)}
                <DescriptionListItem term={name}>
                  {show(terms[term])}
                  {#if before && before[term] !== terms[term]}
                    <Text tag="span" color="secondary">
                      was {show(before[term])}
                    </Text>
                  {/if}
                </DescriptionListItem>
              {/each}
            </DescriptionList>
          </Stack>
          <Stack gap={5}>
            <Heading type="heading-03">History</Heading>
            <Timeline
              live
              order="desc"
              aria-label="History"
              items={events.map((event) => ({
                id: event.id,
                time: event.time,
                titleText: `${event.person} ${did(event)}`,
                descriptionText: event.reason,
                status: statusOf[event.kind],
              }))}
            />
          </Stack>
        </Stack>
      </Section>
    </div>
  </Stack>
</Section>

<style>
  .head {
    display: flex;
    flex-wrap: wrap;
    align-items: end;
    justify-content: space-between;
    gap: 1rem;
  }

  .user {
    flex: 0 1 18rem;
  }

  .columns {
    display: grid;
    gap: 2rem;
    grid-template-columns: repeat(auto-fit, minmax(min(20rem, 100%), 1fr));
  }
</style>
