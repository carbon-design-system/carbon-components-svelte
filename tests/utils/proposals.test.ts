import { createProposals } from "carbon-components-svelte/utils/proposals.js";
import { get } from "svelte/store";

const minutes = (time: string) => {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
};
const before = (time: string, by: number) => {
  const total = minutes(time) - by;
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
};

/** A letter from the bank moves the cut-off, and two times follow it. */
const bank = () =>
  createProposals([
    { id: "cutoff", from: "15:30", to: "15:00", by: "letter" },
    {
      id: "approve",
      from: "15:00",
      to: (now) => before(now.cutoff, 30),
      by: "letter",
    },
    { id: "urgent", from: "17:00", to: "17:30", by: "letter", hold: true },
    { id: "limit", from: "20,000", to: "10,000", by: "limits" },
  ]);

describe("createProposals", () => {
  const read = (proposals: ReturnType<typeof bank>, key: "shown" | "value") =>
    Object.values(get(proposals).items).map((item) => item[key]);

  it("accepts one reason, without what is on hold, and undoes it", () => {
    const proposals = bank();
    expect(read(proposals, "shown")).toEqual([
      "15:00",
      "14:30",
      "17:30",
      "10,000",
    ]);
    expect(read(proposals, "value")).toEqual([
      "15:30",
      "15:00",
      "17:00",
      "20,000",
    ]);

    proposals.accept("letter");
    expect(read(proposals, "value")).toEqual([
      "15:00",
      "14:30",
      "17:00",
      "20,000",
    ]);
    expect(get(proposals).reasons).toEqual([
      { by: "letter", ready: 0, held: 1, accepted: 2 },
      { by: "limits", ready: 1, held: 0, accepted: 0 },
    ]);

    // Nothing left to take: the first decision can still be undone.
    proposals.accept("letter");
    proposals.undo("letter");
    expect(get(proposals).reasons[0]).toMatchObject({ ready: 2, accepted: 0 });
  });

  it("follows what somebody types, until it is accepted", () => {
    const proposals = bank();
    proposals.type("cutoff", "16:00");
    expect(get(proposals).items.cutoff).toMatchObject({
      status: "dismissed",
      typed: true,
      value: "16:00",
    });
    expect(get(proposals).items.approve.to).toBe("15:30");

    proposals.accept("letter");
    proposals.type("cutoff", "17:00");
    expect(get(proposals).items.approve.value).toBe("15:30");
    expect(get(proposals).items.cutoff.value).toBe("17:00");
  });

  it("undoes only what nobody changed since", () => {
    const proposals = bank();
    proposals.accept("letter");
    proposals.putBack("cutoff");
    proposals.undo("letter");
    expect(get(proposals).items.cutoff).toMatchObject({
      status: "dismissed",
      shown: "15:30",
    });
    // It follows the time that was put back.
    expect(get(proposals).items.approve).toMatchObject({
      status: "proposed",
      shown: "15:00",
    });
  });

  it("dismisses a reason with what is on hold, and accepts one", () => {
    const proposals = bank();
    proposals.acceptOne("urgent");
    expect(get(proposals).items.urgent.value).toBe("17:30");
    proposals.dismiss("letter");
    expect(read(proposals, "shown")).toEqual([
      "15:30",
      "15:00",
      "17:30",
      "10,000",
    ]);
  });

  it("ends when two places ask for each other", () => {
    const proposals = createProposals([
      { id: "a", from: 1, to: (now) => now.b + 1, by: "x" },
      { id: "b", from: 5, to: (now) => now.a + 1, by: "x" },
    ]);
    expect(get(proposals).items.a.to).toBe(3);
  });

  it("works out each place of a chain once", () => {
    let calls = 0;
    const count = 12;
    const proposals = createProposals<number>(
      Array.from({ length: count }, (_, i) => ({
        id: `${i}`,
        from: 0,
        by: "x",
        to: (now) => {
          calls++;
          return i === 0 ? 1 : Math.max(now[i - 1], 0) + now[i - 1];
        },
      })),
    );
    expect(get(proposals).items[count - 1].to).toBe(2 ** (count - 1));
    expect(calls).toBe(count);
  });
});
