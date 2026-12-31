<script lang="ts">
  import {
    Button,
    CodeSnippet,
    Timeline,
    TimelineItem,
  } from "carbon-components-svelte";
  import Edit from "carbon-components-svelte/icons/Edit.svelte";

  // A fixed clock and zone keep the days and relative times the same on
  // every machine: Friday 6 November 2026, 15:00 UTC.
  const now = Date.UTC(2026, 10, 6, 15, 0);
  const at = (days: number, hour: number, minute = 0) =>
    Date.UTC(2026, 10, 6 - days, hour, minute);

  const params = new URLSearchParams(window.location.search);
  const count = Number(params.get("count") ?? 0);
  const only = params.get("only");
  const show = (name: string) => !only || only === name;

  const order = [
    {
      id: "ordered",
      time: at(2, 9, 12),
      titleText: "Ordered",
      status: "success" as const,
    },
    {
      id: "packed",
      time: at(1, 16, 40),
      titleText: "Packed",
      descriptionText: "Packed at the Reno warehouse.",
      status: "success" as const,
    },
    {
      id: "shipped",
      time: at(1, 21, 5),
      titleText: "Shipped",
      descriptionText:
        "Handed to the carrier. Tracking 1Z 999 AA1 01 2345 6784.",
      status: "success" as const,
    },
    {
      id: "out",
      time: at(0, 14, 30),
      titleText: "Out for delivery",
      descriptionText: "The driver is 4 stops away.",
      status: "pending" as const,
    },
    {
      id: "delivered",
      titleText: "Delivered",
      descriptionText: "Expected today by 8 PM.",
    },
  ];

  const deploys = [
    {
      id: "d1",
      time: at(0, 14, 20),
      titleText: "Deployed v2.4.1 to production",
      descriptionText: "Triggered by Ada Okafor.",
      status: "success" as const,
    },
    {
      id: "d2",
      time: at(0, 11, 5),
      titleText: "Deploy v2.4.0 failed",
      descriptionText: "Health check timed out after 120 s.",
      status: "error" as const,
    },
    {
      id: "d3",
      time: at(0, 11, 2),
      titleText: "Rolled back to v2.3.9",
      status: "warning" as const,
    },
    {
      id: "d4",
      time: at(1, 17, 45),
      titleText: "Deployed v2.3.9 to staging",
      status: "info" as const,
    },
    {
      id: "d5",
      time: at(1, 9, 30),
      titleText: "Comment from Grace Lee",
      descriptionText: "Looks good to me.",
      icon: Edit,
    },
    {
      id: "d6",
      time: at(30, 10, 0),
      titleText: "Deployed v2.3.0",
      status: "success" as const,
    },
    {
      id: "d7",
      time: at(400, 10, 0),
      titleText: "Deployed v1.0.0",
      status: "success" as const,
    },
  ];

  const changelog = [
    {
      id: "c1",
      time: at(0, 8),
      titleText: "Added dark mode",
      descriptionText: "Follows the system setting.",
    },
    { id: "c2", time: at(1, 8), titleText: "Fixed the export dialog" },
    { id: "c3", time: at(3, 8), titleText: "Faster search" },
    { id: "c4", time: at(8, 8), titleText: "New keyboard shortcuts" },
    { id: "c5", time: at(15, 8), titleText: "Improved onboarding" },
    { id: "c6", time: at(40, 8), titleText: "Initial release" },
  ];

  const night = [
    {
      id: "n1",
      time: at(1, 16, 40),
      titleText: "Token of svc-backup renewed",
      descriptionText: "By the schedule",
    },
    {
      id: "n2",
      time: at(1, 22, 5),
      titleText: "Backup started",
      descriptionText: "file-01 to file-04",
    },
    {
      id: "n3",
      time: at(0, 2, 12),
      titleText: "Signed in with a token",
      descriptionText: "svc-backup, vpn-02",
      status: "warning" as const,
    },
    {
      id: "n4",
      time: at(0, 3, 14),
      titleText: "Alert",
      descriptionText: "38 GB in an hour, usual is 0.3",
      status: "error" as const,
    },
    {
      id: "n5",
      time: at(0, 3, 21),
      titleText: "Both accounts blocked",
      descriptionText:
        "Marte Lien closed the sessions on vpn-02 and vpn-03, and asked the night shift in Tromsø to watch the sign-ins of the backup accounts until eight o'clock",
      status: "success" as const,
    },
    {
      id: "n6",
      time: at(0, 3, 30),
      titleText: "Marte Lien wrote",
      descriptionText: "Copy the disk before anyone restarts file-01.",
      icon: Edit,
    },
    {
      id: "n7",
      titleText: "Look for other uses of the token",
      descriptionText: "Since December 1",
      status: "pending" as const,
    },
  ];

  let expanded = false;

  // `?live` leaves the clock to the page, so the relative times tick.
  const live = params.has("live");
  const bigNow = live ? undefined : now;
  const big = Array.from({ length: count }, (_, index) => ({
    id: index,
    time: (live ? Date.now() : now) - index * 90_000,
    titleText: `Event ${index + 1}`,
    descriptionText:
      index % 3 === 0 ? "A longer line of detail for this event." : "",
    status: (["success", "info", "warning", "error"] as const)[index % 4],
  }));
</script>

<div style="padding: 1rem; max-width: 56rem">
  {#if count > 0}
    <div data-testid="big">
      <Timeline
        aria-label="Large history"
        items={big}
        order="desc"
        groupBy={params.get("group") === "none" ? "none" : "day"}
        limit={Number(params.get("limit") ?? Infinity)}
        now={bigNow}
        locale="en-US"
        timeZone="UTC"
      />
    </div>
  {/if}

  {#if count === 0}
    {#if show("order")}
      <h2>Order tracking</h2>
      <div data-testid="order" style="max-width: 24rem">
        <Timeline
          aria-label="Order 1042"
          items={order}
          {now}
          locale="en-US"
          timeZone="UTC"
        />
      </div>
    {/if}

    {#if show("deploys")}
      <h2>Deploy history</h2>
      <div data-testid="deploys" style="max-width: 28rem">
        <Timeline
          aria-label="Deploys"
          items={deploys}
          order="desc"
          groupBy="day"
          {now}
          locale="en-US"
          timeZone="UTC"
        >
          <svelte:fragment slot="content" let:item>
            {#if item.id === "d2"}
              <Button size="sm" kind="tertiary">View log</Button>
            {/if}
          </svelte:fragment>
        </Timeline>
      </div>
    {/if}

    {#if show("changelog")}
      <h2>Changelog</h2>
      <div data-testid="changelog" style="max-width: 24rem">
        <Timeline
          aria-label="Changelog"
          items={changelog}
          order="desc"
          groupBy="day"
          size="sm"
          limit={3}
          bind:expanded
          {now}
          locale="en-US"
          timeZone="UTC"
        />
      </div>
    {/if}

    {#if show("dense")}
      <h2>Dense</h2>
      <div data-testid="dense" style="max-width: 24rem">
        <Timeline
          aria-label="Order 1042, dense"
          items={order}
          size="sm"
          {now}
          locale="en-US"
          timeZone="UTC"
        />
      </div>
    {/if}

    {#if only?.startsWith("xs")}
      <div data-testid="xs" style="max-width: 45rem">
        <Timeline
          aria-label="Case 4811"
          items={night}
          size="xs"
          order={params.get("order") === "desc" ? "desc" : "asc"}
          groupBy={only === "xs-days" ? "day" : "none"}
          limit={Number(params.get("limit") ?? Infinity)}
          {now}
          locale={params.get("locale") ?? "en-US"}
          timeZone="UTC"
        >
          <svelte:fragment slot="content" let:item>
            {#if item.id === "n4"}
              <CodeSnippet
                type="multi"
                hideCopyButton
                code={"02:58 svc-backup GET /plans/net 7.3 GB\n03:14 rule out-of-hours: 38 GB"}
              />
            {/if}
          </svelte:fragment>
        </Timeline>
      </div>
    {/if}

    {#if show("alternate")}
      <h2>Alternate</h2>
      <div data-testid="alternate">
        <Timeline
          aria-label="Case history"
          items={order}
          layout="alternate"
          {now}
          locale="en-US"
          timeZone="UTC"
        />
      </div>
    {/if}

    {#if show("composed")}
      <h2>Composed</h2>
      <div data-testid="composed" style="max-width: 24rem">
        <Timeline aria-label="Composed">
          <TimelineItem
            titleText="Account created"
            time={at(2, 10)}
            timeZone="UTC"
            locale="en-US"
            {now}
          />
          <TimelineItem titleText="Waiting for review" status="pending">
            <Button size="sm" kind="ghost">Nudge</Button>
          </TimelineItem>
        </Timeline>
      </div>
    {/if}
  {/if}
</div>
