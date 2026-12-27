<script lang="ts">
  import {
    Coachmark,
    CountryPicker,
    DurationInput,
    ExpandableTile,
    Flag,
    HoverCard,
    ImageCompare,
    LanguagePicker,
    Link,
    NumberRangeInput,
    OverflowMenu,
    OverflowMenuItem,
    SelectionBar,
    ShellBanner,
    Tag,
    Timeline,
  } from "carbon-components-svelte";
  import { JP } from "carbon-components-svelte/flags";
</script>

<div data-testid="tile" style="width: 14rem; padding: 1rem;">
  <ExpandableTile>
    <div slot="above">Storage</div>
    <div slot="below">2.4 TB of 5 TB used across 12 buckets.</div>
  </ExpandableTile>
</div>

<div
  data-testid="menu"
  style="position: relative; height: 10rem; padding: 1rem;"
>
  <OverflowMenu open iconDescription="More">
    <OverflowMenuItem text="Edit" />
    <OverflowMenuItem text="Delete" />
  </OverflowMenu>
</div>

<ShellBanner
  placement="above-header"
  title="Viewing as jane@acme.com."
  subtitle="This session is read only. Changes you make here are not saved to the production workspace until you exit impersonation and sign in again with your own account."
/>

<div data-testid="language" style="height: 20rem; padding: 1rem;">
  <LanguagePicker
    labelText="Language"
    values={["ar", "en"]}
    portalMenu={false}
  />
</div>

<div data-testid="compare" style="width: 20rem; padding: 1rem;">
  <ImageCompare ratio="2x1" value={30}>
    <div
      slot="before"
      style="width: 100%; height: 100%; background: #e0e0e0;"
    ></div>
    <div
      slot="after"
      style="width: 100%; height: 100%; background: #a7f0ba;"
    ></div>
  </ImageCompare>
</div>

<div
  data-testid="hover-card"
  style="position: relative; height: 12rem; padding: 1rem;"
>
  <HoverCard open aria-label="Profile">
    <Link slot="trigger" href="#user">@octocat</Link>
    Maintainer. San Francisco.
  </HoverCard>
</div>

<div
  data-testid="coachmark"
  style="position: relative; height: 12rem; padding: 1rem;"
>
  <Coachmark open titleText="Export in bulk" align="bottom-start">
    Select rows, then export them together.
  </Coachmark>
</div>

<div data-testid="timeline" style="max-width: 24rem; padding: 1rem;">
  <Timeline
    aria-label="History"
    items={[
      {
        id: "a",
        time: Date.now() - 2 * 3_600_000,
        titleText: "Deployed",
        status: "success",
      },
      { id: "b", time: Date.now() - 26 * 3_600_000, titleText: "Started" },
    ]}
  />
</div>

<!-- The root is a size container: it must take its parent's width, side by
     side when it fits two fields and stacked under 14rem, even as an
     auto-width flex item. -->
<div data-testid="range-wide" style="max-width: 24rem; padding: 1rem;">
  <NumberRangeInput labelText="Price" />
</div>

<div data-testid="range-narrow" style="width: 12rem; padding: 1rem;">
  <NumberRangeInput labelText="Price" />
</div>

<div
  data-testid="range-flex"
  style="display: flex; max-width: 24rem; padding: 1rem;"
>
  <NumberRangeInput labelText="Price" />
</div>

<div data-testid="flags" style="padding: 1rem;">
  <Flag flag={JP} size={32} />
  <Flag code="XK" size={32} />
</div>

<div data-testid="country" style="height: 20rem; padding: 1rem;">
  <CountryPicker labelText="Country" values={["CH", "XK"]} portalMenu={false} />
</div>

<div data-testid="selection" style="padding: 1rem;">
  <SelectionBar count={2}>
    <svelte:fragment slot="items">
      <Tag filter>API gateway</Tag>
      <Tag filter>Billing</Tag>
    </svelte:fragment>
  </SelectionBar>
</div>

<div data-testid="duration" style="max-width: 24rem; padding: 1rem;">
  <DurationInput labelText="Length" value={5_400_000} />
</div>
