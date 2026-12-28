<script lang="ts">
  import "carbon-components-svelte/css/viz.css";
  import { Stack, Tile, UserAvatar } from "carbon-components-svelte";
  import { RunPlan, type RunPlanNode } from "carbon-components-svelte/viz";

  const incident: RunPlanNode = {
    type: "group",
    label: "Checkout is down",
    secondaryLabel: "02:14, 9 min",
    children: [
      {
        id: "alarm",
        label: "Alarm",
        secondaryLabel: "Done 02:05",
        status: "complete",
      },
      {
        type: "parallel",
        children: [
          {
            id: "logs",
            label: "Logs",
            secondaryLabel: "Certificate ended",
            status: "complete",
          },
          {
            id: "changes",
            label: "Changes",
            secondaryLabel: "None since Fri",
            status: "complete",
          },
          {
            id: "traffic",
            label: "Traffic",
            secondaryLabel: "Stopped",
            status: "stopped",
          },
        ],
      },
      {
        type: "loop",
        max: 2,
        value: 1,
        children: [
          {
            id: "fix",
            label: "Fix",
            secondaryLabel: "2 min",
            status: "complete",
          },
          {
            id: "test",
            label: "Test buy",
            secondaryLabel: "For Fix",
            status: "active",
          },
        ],
      },
      { id: "ada", label: "Ada Lind", secondaryLabel: "Release?" },
      { id: "release", label: "Release" },
    ],
  };

  const build: RunPlanNode = {
    type: "sequence",
    children: [
      { id: "build", label: "Build", status: "complete" },
      {
        type: "parallel",
        children: [
          { id: "unit", label: "Unit tests", status: "complete" },
          {
            type: "loop",
            max: 3,
            children: [
              { id: "fix", label: "Fix", status: "active" },
              { id: "check", label: "Check" },
            ],
          },
          {
            type: "sequence",
            children: [
              { id: "image", label: "Image", status: "invalid" },
              {
                id: "scan",
                label: "Scan for known vulnerabilities",
                secondaryLabel: "Every layer of the image",
              },
            ],
          },
          {
            type: "group",
            label: "Site",
            children: [{ id: "docs", label: "Docs", status: "complete" }],
          },
        ],
      },
      { id: "ship", label: "Ship" },
    ],
  };

  const open: RunPlanNode = {
    type: "parallel",
    children: [
      { id: "a", label: "Order", status: "complete" },
      { id: "b", label: "Invoice" },
    ],
  };

  const release: RunPlanNode = {
    type: "sequence",
    children: [
      {
        type: "parallel",
        children: [
          { id: "lint", label: "Lint", status: "complete" },
          { id: "types", label: "Types", status: "complete" },
        ],
      },
      { id: "package", label: "Package", status: "active" },
    ],
  };

  const folder: RunPlanNode = {
    type: "sequence",
    children: [
      {
        type: "loop",
        max: 3,
        value: 2,
        children: [
          { id: "layout", label: "Layout", status: "active" },
          {
            id: "proof",
            label: "Proof",
            secondaryLabel: "Checked twice",
            status: "waiting",
          },
        ],
      },
      { id: "files", label: "Fresh files", secondaryLabel: "3 of 4" },
      { id: "send", label: "Send" },
    ],
  };

  const poster: RunPlanNode = {
    type: "sequence",
    children: [
      { id: "draft", label: "Draft", status: "complete" },
      {
        type: "loop",
        max: 3,
        value: 1,
        children: [
          {
            type: "parallel",
            children: [
              { id: "desktop", label: "Desktop", status: "complete" },
              { id: "phone", label: "Phone", status: "complete" },
            ],
          },
          {
            type: "group",
            label: "Print",
            children: [{ id: "color", label: "Color", status: "active" }],
          },
        ],
      },
      { id: "publish", label: "Publish" },
    ],
  };

  let selected: string | number | undefined = "logs";
</script>

<main style="padding: 1rem;">
  <h1 class="bx--visually-hidden">Plans</h1>
  <Stack gap={7}>
    <RunPlan
      plan={incident}
      label="Incident"
      selectable
      bind:selected
      data-testid="incident"
      let:step
    >
      <UserAvatar size="md" name={step.label} imageDescription="" />
      <svelte:fragment slot="group" let:group>
        <UserAvatar size="md" name={group.label} imageDescription="" />
      </svelte:fragment>
    </RunPlan>
    <RunPlan plan={build} label="Build" data-testid="build" />
    <RunPlan plan={release} label="Release" data-testid="release" />
    <RunPlan
      plan={folder}
      label="Folder"
      highlight={["layout", "files"]}
      data-testid="folder"
    />
    <Tile>
      <RunPlan plan={open} label="Order" />
    </Tile>
    <div style="max-width: 22.375rem;">
      <Stack gap={7}>
        <RunPlan
          plan={incident}
          label="Incident on a phone"
          vertical
          data-testid="vertical"
        />
        <RunPlan plan={build} label="Build on a phone" vertical />
        <RunPlan
          plan={poster}
          label="Poster on a phone"
          vertical
          data-testid="poster"
        />
      </Stack>
    </div>
    <RunPlan label="Loading" loading />
    <RunPlan label="Failed" error />
    <RunPlan label="Empty" />
  </Stack>
</main>
