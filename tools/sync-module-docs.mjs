import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { MODULE_MANIFEST } from "../src/modules/manifest.ts";
import { renderModuleTableMarkdown } from "../src/modules/manifestDocs.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const readmePath = path.join(rootDir, "docs", "README.md");

const BEGIN_MARKER = "<!-- BEGIN:MODULE_TABLE -->";
const END_MARKER = "<!-- END:MODULE_TABLE -->";

const raw = fs.readFileSync(readmePath, "utf8");
const eol = raw.includes("\r\n") ? "\r\n" : "\n";
const beginIndex = raw.indexOf(BEGIN_MARKER);
const endIndex = raw.indexOf(END_MARKER);

if (beginIndex === -1 || endIndex === -1 || endIndex <= beginIndex) {
  console.error(
    `Could not find ${BEGIN_MARKER} ... ${END_MARKER} markers in docs/README.md.`,
  );
  process.exit(1);
}

const table = renderModuleTableMarkdown(MODULE_MANIFEST).replace(/\n/g, eol);
const before = raw.slice(0, beginIndex + BEGIN_MARKER.length);
const after = raw.slice(endIndex);
const updated = `${before}${eol}${table}${eol}${after}`;

if (updated !== raw) {
  fs.writeFileSync(readmePath, updated, "utf8");
  console.log(
    `Updated docs/README.md module table (${MODULE_MANIFEST.length} modules).`,
  );
} else {
  console.log(
    `docs/README.md module table is already up to date (${MODULE_MANIFEST.length} modules).`,
  );
}
