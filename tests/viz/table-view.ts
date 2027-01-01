import { screen, within } from "@testing-library/svelte";
import { user } from "../utils/user";

const NAME = /data table$/;

/** The cells of the table that a chart shows after a press on its button. */
export async function showTable(): Promise<(string | undefined)[][]> {
  await user.click(screen.getByRole("button", { name: "Show as table" }));
  const view = screen.getByRole("region", { name: NAME });
  return within(view)
    .getAllByRole("row")
    .map((row) =>
      Array.from(row.querySelectorAll("th, td"), (cell) =>
        // ICU versions differ in how they join a date and a time.
        cell.textContent?.replace(" at ", ", ").trim(),
      ),
    );
}
