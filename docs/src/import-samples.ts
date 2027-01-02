// The file and the server for the example of "Import a CSV file".

/**
 * Reads quotes, line breaks in quotes, and the separator that the first line
 * uses most. Stands in for the CSV library of your app.
 */
export function parseCsv(text: string): { head: string[]; rows: string[][] } {
  const source = text.replace(/^\uFEFF/, "");
  const firstLine = source.split("\n", 1)[0];
  const separator = [",", ";", "\t"].reduce((best, next) =>
    firstLine.split(next).length > firstLine.split(best).length ? next : best,
  );
  const lines: string[][] = [];
  let line: string[] = [];
  let value = "";
  let quoted = false;

  const endLine = () => {
    line.push(value.trim());
    if (line.some(Boolean)) lines.push(line);
    line = [];
    value = "";
  };

  for (let i = 0; i < source.length; i++) {
    const char = source[i];
    if (quoted) {
      if (char !== '"') value += char;
      else if (source[i + 1] === '"') value += source[++i];
      else quoted = false;
    } else if (char === '"') {
      quoted = true;
    } else if (char === separator) {
      line.push(value.trim());
      value = "";
    } else if (char === "\n") {
      endLine();
    } else {
      value += char;
    }
  }
  endLine();
  const [head = [], ...rows] = lines;
  return { head, rows };
}

const COMPANIES = [
  ["Veltrane Logistik GmbH", "veltrane", "DE"],
  ["Osakana Data KK", "osakana", "JP"],
  ["Banco del Cierzo SA", "cierzo", "ES"],
  ["Harrow & Finch Ltd", "harrowfinch", "GB"],
  ["Tidewell Energy, Inc.", "tidewell", "US"],
  ["Nordlys Papir AS", "nordlys", "NO"],
];

/** What is wrong in the file, by row and column. */
const MISTAKES: Record<number, [number, string]> = {
  211: [3, "Deutschland"],
  388: [3, "Deutschland"],
  702: [2, "info@nordlys"],
  1406: [3, "Germany"],
  3012: [3, "Deutschland"],
  4100: [2, "lena fischer@cierzo.example"],
  5250: [3, "Germany"],
  6005: [4, "30 days"],
  7733: [0, "S-04118"],
  9001: [3, "Deutschland"],
  10440: [4, "at once"],
  11873: [1, ""],
};

/** 12,000 suppliers as another system exports them. */
export function exampleFile(): File {
  const lines = ["No.;Company;E-Mail;Country;Payment days;Notes"];
  for (let i = 0; i < 12_000; i++) {
    const [name, host, country] = COMPANIES[i % COMPANIES.length];
    const row = [
      `S-${10_001 + i}`,
      `${name} ${i + 1}`,
      `contact${i + 1}@${host}.example`,
      country,
      ["14", "30", "60"][i % 3],
      i % 500 === 0 ? '"Pays by ""SEPA""; ask first"' : "",
    ];
    const mistake = MISTAKES[i];
    if (mistake) row[mistake[0]] = mistake[1];
    lines.push(row.join(";"));
  }
  return new File([lines.join("\r\n")], "suppliers.csv", { type: "text/csv" });
}

// The requests fail without a network, as yours do.
async function request(ms: number) {
  await new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
  if (!navigator.onLine) throw new Error("No network");
}

/** Stands in for a request: the suppliers you have, by number. */
export async function usedNumbers(): Promise<Map<string, string>> {
  await request(400);
  return new Map([
    ["S-04117", "Calder Print Works Ltd"],
    ["S-04118", "Merlow Textiles BV"],
  ]);
}

/** Stands in for a request that takes all rows or none. */
export async function sendRows(
  rows: Record<string, string>[],
  onProgress: (count: number) => void,
) {
  for (let count = 0; count < rows.length; count += 1000) {
    onProgress(count);
    // eslint-disable-next-line no-await-in-loop -- one part after the other
    await request(120);
  }
  onProgress(rows.length);
}
