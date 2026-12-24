<script>
  import { Citation, Link, Stack } from "carbon-components-svelte";

  const sources = {
    1: {
      place: "OpenShift",
      title: "Events of watsonx-prod",
      quote: "02:14 worker-fra-03: Container granite-inference was OOMKilled.",
      date: "Read today at 14:08",
      href: "#events",
    },
    2: {
      place: "GitHub Enterprise, platform/runbooks",
      title: "Runbook: granite-inference",
      quote:
        "The memory limit is 8 GiB per pod. Ask the platform team before you raise it.",
      date: "Changed 3 December 2026",
      href: "#runbook",
    },
    3: {
      place: "Red Hat documentation, OpenShift 4.18",
      title: "Resource limits of containers",
      quote:
        "A container that uses more memory than its limit is stopped and started again by its restart policy.",
      date: "Changed 9 October 2026",
      href: "#limits",
    },
  };

  const labelText = (source) => `Source ${source}, ${sources[source].title}`;
</script>

<p>
  <Citation sources={[1]} {labelText}>
    Both restarts last night were out-of-memory kills.
    <svelte:fragment slot="card" let:source>
      {@const { place, title, quote, date, href } = sources[source]}
      <Stack gap={2}>
        <small>{place}</small>
        <strong>{title}</strong>
      </Stack>
      <p>{quote}</p>
      <Stack orientation="horizontal" gap={5}>
        <Link {href}>Open</Link>
        <small>{date}</small>
      </Stack>
    </svelte:fragment>
  </Citation>
  <Citation sources={[2, 3]} {labelText}>
    A pod may use 8 GiB, and is stopped as soon as it needs more.
    <svelte:fragment slot="card" let:source>
      {@const { place, title, quote, date, href } = sources[source]}
      <Stack gap={2}>
        <small>{place}</small>
        <strong>{title}</strong>
      </Stack>
      <p>{quote}</p>
      <Stack orientation="horizontal" gap={5}>
        <Link {href}>Open</Link>
        <small>{date}</small>
      </Stack>
    </svelte:fragment>
  </Citation>
</p>
