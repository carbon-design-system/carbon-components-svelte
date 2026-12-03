// @vitest-environment node
import CidrInput from "carbon-components-svelte/CidrInput/CidrInput.svelte";
import { renderSSR } from "../utils/ssr";

describe("CidrInput (server)", () => {
  it("renders the range of a block as helper text", () => {
    const { document } = renderSSR(CidrInput, {
      id: "subnet",
      labelText: "Subnet",
      value: "10.240.0.0/24",
    });

    const input = document.querySelector("input");
    expect(input?.value).toBe("10.240.0.0/24");
    const helper = document.getElementById(
      input?.getAttribute("aria-describedby") ?? "",
    );
    expect(helper?.textContent).toMatch(/10\.240\.0\.255.*256 addresses/);
  });

  it("renders the error for a value set before render", () => {
    const { document } = renderSSR(CidrInput, {
      id: "subnet",
      labelText: "Subnet",
      value: "10.240.0.5/24",
    });

    const input = document.querySelector("input");
    expect(input?.getAttribute("aria-invalid")).toBe("true");
    const error = document.getElementById(
      input?.getAttribute("aria-errormessage") ?? "",
    );
    expect(error?.textContent).toMatch(/Did you mean .*10\.240\.0\.0\/24/);
  });
});
