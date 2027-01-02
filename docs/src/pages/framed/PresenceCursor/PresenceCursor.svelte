<script lang="ts">
  import {
    AgentAvatar,
    ContainedList,
    ContainedListItem,
    PresenceCursor,
    UserAvatar,
  } from "carbon-components-svelte";
  import { onMount } from "svelte";

  type Other = {
    name: string;
    creature?: number;
    owner?: string;
    activity?: string;
    /** Where they go, in parts of the canvas. Stands in for your server. */
    path: [x: number, y: number][];
  };

  const others: Other[] = [
    {
      name: "Mei Tanaka",
      activity: "moves the gateway",
      path: [
        [0.12, 0.18],
        [0.2, 0.3],
        [0.3, 0.36],
        [0.24, 0.24],
      ],
    },
    {
      name: "Jonas Weber",
      path: [
        [0.62, 0.1],
        [0.74, 0.16],
        [0.92, 0.2],
        [0.78, 0.12],
      ],
    },
    {
      name: "Code Engineer",
      creature: 0,
      owner: "Mei Tanaka",
      activity: "opened #2319",
      path: [[0.1, 0.6]],
    },
    {
      name: "Load Test",
      creature: 2,
      owner: "Jonas Weber",
      activity: "replays 600 a second",
      path: [
        [0.9, 0.86],
        [0.8, 0.7],
      ],
    },
  ];

  let width = 0;
  let height = 0;
  let step = 0;

  onMount(() => {
    const timer = setInterval(() => {
      step += 1;
    }, 1200);
    return () => clearInterval(timer);
  });
</script>

<div class="page">
  <div class="canvas" bind:clientWidth={width} bind:clientHeight={height}>
    {#each others as { name, creature, owner, activity, path } (name)}
      {@const [x, y] = path[step % path.length]}
      <PresenceCursor
        {name}
        {creature}
        {owner}
        activity={creature === undefined ? undefined : activity}
        x={x * width}
        y={y * height}
      />
    {/each}
  </div>
  <ContainedList labelText="Here now">
    {#each others as { name, creature, owner, activity } (name)}
      <ContainedListItem>
        <div class="person">
          {#if creature === undefined}
            <UserAvatar size="sm" {name} backgroundColor="auto" />
          {:else}
            <AgentAvatar size="sm" {creature} {owner} backgroundColor="auto" />
          {/if}
          <div>
            <div>{name}</div>
            {#if activity}<div class="activity">{activity}</div>{/if}
          </div>
        </div>
      </ContainedListItem>
    {/each}
  </ContainedList>
</div>

<style>
  .page {
    display: flex;
    flex-wrap: wrap;
    gap: 1rem;
  }

  .canvas {
    position: relative;
    overflow: hidden;
    flex: 1 1 24rem;
    min-block-size: 20rem;
    border: 1px solid var(--cds-border-subtle);
    background: radial-gradient(var(--cds-border-subtle) 1px, transparent 1px) 0
      0 / 1rem 1rem;
  }

  .page > :global(.bx--contained-list) {
    flex: 1 1 14rem;
  }

  .person {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  .activity {
    color: var(--cds-text-secondary);
    font-size: 0.75rem;
    line-height: 1rem;
  }
</style>
