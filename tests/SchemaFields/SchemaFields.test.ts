import { render, screen, within } from "@testing-library/svelte";
import { user } from "../utils/user";
import SchemaFields from "./SchemaFields.test.svelte";
import { saved, settings, source } from "./source.js";

const object = (properties: object, required: string[] = []) => ({
  type: "object",
  properties,
  required,
});

const save = () => user.click(screen.getByRole("button", { name: "Save" }));

describe("SchemaFields", () => {
  it("sends what was typed, as the schema describes it", async () => {
    const onSubmit = vi.fn();
    render(SchemaFields, { schema: source, settings, data: saved, onSubmit });

    const port = screen.getByLabelText("Port");
    await user.clear(port);
    await user.type(port, "5433");
    await user.click(screen.getByRole("button", { name: "Add another table" }));
    const row = screen.getByRole("group", { name: "Table 3" });
    await user.type(within(row).getByLabelText("Table"), "orders");
    await user.click(screen.getByLabelText("Bank holidays"));
    await user.selectOptions(screen.getByLabelText("Run every"), "1d");
    await save();

    expect(onSubmit).toHaveBeenCalledWith({
      ...saved,
      connection: { ...saved.connection, port: 5433 },
      tables: [...saved.tables, { table: "orders", load: "all" }],
      schedule: {
        ...saved.schedule,
        every: "1d",
        skip: ["weekend", "holiday"],
      },
    });
  });

  it("draws the fields of the chosen kind, and keeps the ones they share", async () => {
    render(SchemaFields, { schema: source, settings });
    const host = screen.getByLabelText("Host");
    await user.type(host, "db1.example.com");

    await user.click(screen.getByLabelText("SFTP"));
    expect(screen.getByLabelText("Host")).toBe(host);
    expect(screen.getByLabelText("Port")).toHaveValue(22);
    expect(screen.getByLabelText("Private key")).toBeInTheDocument();
    expect(
      screen.queryByRole("group", { name: "Tables" }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByLabelText("HTTP API"));
    expect(screen.queryByLabelText("Host")).not.toBeInTheDocument();
    expect(screen.getByLabelText("HTTP API")).toHaveFocus();
  });

  it("marks what can stay empty, but not a box", () => {
    render(SchemaFields, {
      schema: object({
        a: { type: "string", title: "City" },
        b: { type: "boolean", title: "News" },
        c: { type: "string", title: "Code", readOnly: true },
      }),
      data: { c: "K-1" },
    });
    expect(screen.getByLabelText("City (optional)")).toBeInTheDocument();
    expect(screen.getByLabelText("News")).toBeInTheDocument();
    expect(screen.getByLabelText("Code")).toHaveAttribute("readonly");
  });

  it("keeps the values of a read-only list readable", () => {
    render(SchemaFields, {
      schema: object({
        tugs: {
          type: "array",
          title: "Tugs",
          readOnly: true,
          minItems: 1,
          items: {
            title: "Tug",
            ...object({ name: { type: "string", title: "Name" } }),
          },
        },
      }),
      data: { tugs: [{ name: "Bugsier 7" }] },
    });
    const name = screen.getByLabelText("Name");
    expect(name).toHaveAttribute("readonly");
    expect(name).toBeEnabled();
    // Only the one of the page.
    expect(screen.getAllByRole("button")).toHaveLength(1);
    expect(screen.queryByText(/required/)).not.toBeInTheDocument();
  });

  it("names a list inside a group", () => {
    render(SchemaFields, {
      schema: object({
        office: {
          title: "Office",
          ...object({
            phones: {
              type: "array",
              title: "Phones",
              description: "With the area code",
              items: {
                title: "Phone",
                ...object({ number: { type: "string", title: "Number" } }),
              },
            },
          }),
        },
      }),
    });
    const phones = screen.getByRole("group", { name: "Phones" });
    expect(phones).toHaveAccessibleDescription("With the area code");
  });

  it("leaves out a read-only field that is empty, and its group", () => {
    render(SchemaFields, {
      schema: object({
        about: {
          ...object({ id: { type: "string", title: "Id" } }),
          title: "About",
          readOnly: true,
        },
        name: { type: "string", title: "Name" },
      }),
    });
    expect(screen.queryByText("About")).not.toBeInTheDocument();
    expect(screen.queryByText("Id")).not.toBeInTheDocument();
  });

  it("keeps a chosen number a number, in buttons and in a menu", async () => {
    const onSubmit = vi.fn();
    render(SchemaFields, {
      schema: object(
        {
          a: { title: "Copies", enum: [1, 2] },
          b: { title: "Days", enum: [7, 30, 90, 365] },
        },
        ["a", "b"],
      ),
      onSubmit,
    });
    await user.click(screen.getByLabelText("2"));
    await user.selectOptions(screen.getByLabelText("Days"), "30");
    await save();
    expect(onSubmit).toHaveBeenCalledWith({ a: 2, b: 30 });
  });

  it("draws a group in a row, with its own rows inside", async () => {
    const onSubmit = vi.fn();
    const disk = object({ size: { type: "integer", title: "Size" } }, ["size"]);
    render(SchemaFields, {
      schema: object(
        {
          servers: {
            type: "array",
            title: "Servers",
            minItems: 1,
            items: {
              title: "Server",
              ...object(
                {
                  net: {
                    title: "Network",
                    ...object({ ip: { type: "string", title: "Address" } }, [
                      "ip",
                    ]),
                  },
                  disks: {
                    type: "array",
                    title: "Disks",
                    items: { ...disk, title: "Disk" },
                  },
                },
                ["net"],
              ),
            },
          },
        },
        ["servers"],
      ),
      onSubmit,
    });
    const server = screen.getByRole("group", { name: "Server 1" });
    expect(
      within(server).getByRole("group", { name: "Network" }),
    ).toBeInTheDocument();
    await user.type(within(server).getByLabelText("Address"), "10.0.0.1");
    await user.click(within(server).getByRole("button", { name: "Add disk" }));
    await user.type(within(server).getByLabelText("Size"), "20");
    await save();
    expect(onSubmit).toHaveBeenCalledWith({
      servers: [{ net: { ip: "10.0.0.1" }, disks: [{ size: 20 }] }],
    });
  });

  it("draws a component of the page for a format", () => {
    render(SchemaFields, {
      schema: object({
        from: { type: "string", format: "date", title: "From" },
      }),
      data: { from: "2026-12-31" },
    });
    const input = screen.getByLabelText("From (optional)");
    expect(input).toHaveAttribute("type", "date");
    expect(input).toHaveValue("2026-12-31");
  });
});
