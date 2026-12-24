<script>
  import { FileField, Form, TextInput } from "carbon-components-svelte";

  const file = (name, size) => new File(["x".repeat(size)], name);

  const pem = () => file("certificate-2027.pem", 4000);
  const many = [
    pem(),
    file("orders.pdf", 21_000),
    file("chain-intermediate-rheinwerk-logistik-gmbh-2027.pem", 11_000),
    file("root.pem", 2000),
  ];

  // One file ends each way, and one stays at 62 percent.
  function upload(file, { progress }) {
    if (file.name === "orders.pdf") {
      return Promise.reject(new Error("The connection was lost."));
    }
    if (file.name.startsWith("chain")) {
      progress(0.62);
      return new Promise(() => {});
    }
    return Promise.resolve();
  }

  const stays = (_file, { progress }) => {
    progress(0.62);
    return new Promise(() => {});
  };
  const fails = () => Promise.reject(new Error("The connection was lost."));

  let files = [];
</script>

<div style="padding: 1rem; max-width: 40rem">
  <Form
    data-testid="form"
    style="display: grid; gap: 1.5rem; grid-template-columns: repeat(auto-fit, minmax(15rem, 1fr))"
    on:submit={(event) => event.preventDefault()}
  >
    <TextInput labelText="Supplier" value="Rheinwerk Logistik GmbH" />
    <FileField
      id="certificate"
      labelText="Certificate"
      helperText="PEM, up to 10 kB."
      accept={[".pem"]}
      maxFileSize={10_000}
      name="certificate"
      required
      bind:files
    />
    <FileField labelText="With a file" files={[pem()]} />
    <FileField
      labelText="Invalid"
      files={[pem()]}
      invalid
      invalidText="This certificate has expired."
    />
    <FileField
      labelText="Empty and invalid"
      invalid
      invalidText="Add the certificate."
    />
    <FileField
      labelText="Warning"
      files={[pem()]}
      warn
      warnText="Expires in 9 days."
    />
    <FileField labelText="Uploading" files={[pem()]} upload={stays} />
    <FileField labelText="Failed" files={[pem()]} upload={fails} />
    <FileField
      labelText="Uploaded"
      files={[pem()]}
      upload={() => Promise.resolve()}
    />
    <FileField labelText="Disabled" files={[pem()]} disabled />
    <FileField labelText="Read-only" files={[pem()]} readonly />
    <FileField labelText="Read-only and empty" readonly />
    <FileField labelText="Extra small" size="xs" files={[pem()]} />
    <FileField labelText="Small" size="sm" files={[pem()]} />
    <FileField labelText="Large" size="xl" files={[pem()]} />
    <FileField labelText="Disabled and empty" disabled />
    <div style="grid-column: 1 / -1">
      <FileField
        id="certificates"
        labelText="Certificates"
        helperText="PEM, up to 1 MB."
        multiple
        files={many}
        {upload}
      />
    </div>
    <button type="submit">Send</button>
  </Form>
</div>
