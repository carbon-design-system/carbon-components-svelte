import fs from "node:fs";
import { BASE_URL, SITEMAP_PATH } from "./constants";
import { formatCount, logStep } from "./report.ts";
import { getComponentNames } from "./utils";

const url = (path: string, priority: string) => `
  <url>
    <loc>${BASE_URL}/${path}</loc>
    <changefreq>weekly</changefreq>
    <priority>${priority}</priority>
  </url>`;

const urls = [
  url("", "1.0"),
  ...getComponentNames().map((name) => url(`components/${name}`, "0.8")),
  url("llms.txt", "0.5"),
  url("llms-full.txt", "0.5"),
];

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join("")}
</urlset>
`;

fs.writeFileSync(SITEMAP_PATH, sitemap);

logStep("Sitemap", formatCount(urls.length, "URL"));
