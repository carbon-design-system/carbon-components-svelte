<script>
  import { Timeline } from "carbon-components-svelte";

  const now = Date.UTC(2027, 0, 12, 6, 0);
  const at = (day, hour, minute) => Date.UTC(2027, 0, day, hour, minute);

  const events = [
    {
      id: "renewed",
      time: at(11, 16, 40),
      titleText: "Token of svc-backup renewed",
      descriptionText: "By the schedule",
    },
    {
      id: "backup",
      time: at(11, 22, 5),
      titleText: "Backup started",
      descriptionText: "file-01 to file-04",
    },
    {
      id: "token",
      time: at(12, 2, 12),
      titleText: "Signed in with a token",
      descriptionText: "svc-backup, vpn-02",
      status: "warning",
    },
    {
      id: "drawings",
      time: at(12, 2, 14),
      titleText: "Read station drawings",
      descriptionText: "svc-backup, file-01, 12.1 GB",
      status: "error",
    },
    {
      id: "alert",
      time: at(12, 3, 14),
      titleText: "Alert",
      descriptionText: "38 GB in an hour, usual is 0.3",
      status: "error",
    },
    {
      id: "blocked",
      time: at(12, 3, 21),
      titleText: "Both accounts blocked",
      descriptionText: "Marte Lien",
      status: "success",
    },
    {
      id: "search",
      titleText: "Look for other uses of the token",
      descriptionText: "Since December 1",
      status: "pending",
    },
  ];
</script>

<Timeline
  aria-label="Case 4811"
  items={events}
  size="xs"
  groupBy="day"
  {now}
  timeZone="UTC"
/>
