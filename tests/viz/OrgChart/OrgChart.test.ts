import { render, screen, waitFor } from "@testing-library/svelte";
import { user } from "../../utils/user";
import OrgChart from "./OrgChart.test.svelte";

const slider = () => screen.getByRole("slider", { name: "People" });
const cards = () =>
  Array.from(document.querySelectorAll<SVGGElement>(".bx--viz-org__node"));
const names = () =>
  cards().map((card) => card.querySelector(".bx--viz-org__name")?.textContent);
const cells = () =>
  Array.from(screen.getByRole("table").querySelectorAll("tr")).map((row) =>
    Array.from(row.children).map((cell) => cell.textContent?.trim()),
  );

describe("OrgChart", () => {
  it("says who someone is, and who they report to", async () => {
    render(OrgChart);
    slider().focus();

    await user.keyboard("{ArrowDown}{ArrowDown}");
    expect(slider()).toHaveAttribute(
      "aria-valuetext",
      "Tomás Reis, Production, Make, reports to Inês Duarte, 1 report, expanded",
    );
  });

  it("folds reports at the count, and selects at the card", async () => {
    const onselect = vi.fn();
    const ontoggle = vi.fn();
    render(OrgChart, { options: { selectable: true }, onselect, ontoggle });

    await user.click(cards()[1]);
    expect(onselect).toHaveBeenCalledWith(
      expect.objectContaining({
        id: "t",
        sublabel: "Production",
        group: "Make",
      }),
    );
    expect(ontoggle).not.toHaveBeenCalled();

    await user.click(
      cards()[1].querySelector(".bx--viz-org__count") as Element,
    );
    expect(ontoggle).toHaveBeenCalledWith({ id: "t", collapsed: true });
    expect(onselect).toHaveBeenCalledTimes(1);
    expect(names()).toEqual(["Inês Duarte", "Tomás Reis", "Noor Haddad"]);
  });

  it("leaves out a team that is hidden, with who reports to it", async () => {
    const onselect = vi.fn();
    const onlegend = vi.fn();
    render(OrgChart, { options: { selectable: true }, onselect, onlegend });

    await user.click(screen.getByRole("button", { name: "Make" }));
    expect(onlegend).toHaveBeenCalledWith({ series: "Make", hidden: true });
    expect(names()).toEqual(["Inês Duarte", "Noor Haddad"]);

    // Of the row in the data, not of the card.
    await user.click(cards()[1]);
    expect(onselect).toHaveBeenCalledWith(
      expect.objectContaining({ id: "n", index: 3 }),
    );
  });

  it("says a cut name whole in the tooltip", async () => {
    render(OrgChart, { options: { cardWidth: 90 } });
    expect(names()[0]).toMatch(/…$/);

    slider().focus();
    await user.keyboard("{ArrowDown}");
    await waitFor(() =>
      expect(
        document.querySelector(".bx--viz-chart-tooltip"),
      ).toHaveTextContent(/Inês Duarte\s*Job\s*Site manager/),
    );
  });

  it("has columns in the table for what the cards say", async () => {
    const { rerender } = render(OrgChart, { options: { view: "table" } });
    expect(cells().slice(0, 3)).toEqual([
      ["Name", "Job", "Team", "Reports to"],
      ["Inês Duarte", "Site manager", "", ""],
      ["Tomás Reis", "Production", "Make", "Inês Duarte"],
    ]);

    await rerender({
      options: { view: "table", sublabel: undefined, group: undefined },
    });
    expect(cells()[2]).toEqual(["Tomás Reis", "Inês Duarte"]);
  });
});
