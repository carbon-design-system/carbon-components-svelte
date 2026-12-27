const COMPANIES = ["Acme", "Globex", "Initech", "Umbrella", "Soylent"];

export function buildRows(count: number) {
  const rows = [];
  for (let i = 0; i < count; i++) {
    rows.push({
      id: i,
      name: `Row ${i}`,
      age: (i * 37) % 100,
      contact: { company: COMPANIES[i % COMPANIES.length] },
    });
  }
  return rows;
}
