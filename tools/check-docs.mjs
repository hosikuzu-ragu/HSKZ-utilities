import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { MODULE_MANIFEST } from "../src/modules/manifest.ts";
import { renderModuleTableMarkdown } from "../src/modules/manifestDocs.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");

const BEGIN_MARKER = "<!-- BEGIN:MODULE_TABLE -->";
const END_MARKER = "<!-- END:MODULE_TABLE -->";

function walkFiles(dir, predicate, results = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(fullPath, predicate, results);
    } else if (predicate(fullPath)) {
      results.push(fullPath);
    }
  }
  return results;
}

function stripComments(source) {
  return source.replace(
    /(["'`])(?:\\.|(?!\1)[^\\])*\1|\/\/[^\r\n]*|\/\*[\s\S]*?\*\//g,
    (match, quote) => (quote ? match : ""),
  );
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function readNamespace() {
  const configPath = path.join(rootDir, "src", "globalConfig", "globalConfig.ts");
  const text = fs.readFileSync(configPath, "utf8");
  const match = /NAME_SPACE\s*:\s*["']([^"']+)["']/.exec(text);
  if (!match) {
    throw new Error("Could not find NAME_SPACE in src/globalConfig/globalConfig.ts");
  }
  return match[1];
}

function parseActiveModuleImports(indexFilePath) {
  const text = fs.readFileSync(indexFilePath, "utf8");
  const ids = [];
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (trimmed.startsWith("//") || trimmed.startsWith("/*") || trimmed.startsWith("*")) {
      continue;
    }
    const match = /^import\s+["']\.\/([^/"']+)\/main\.ts["'];?$/.exec(trimmed);
    if (match) {
      ids.push(match[1]);
    }
  }
  return ids;
}

const errors = [];

// 1. Verify manifest IDs, src/modules/index.ts, src/modules/* dirs, and docs/modules/*.md match
const modulesDir = path.join(rootDir, "src", "modules");
const moduleDocsDir = path.join(rootDir, "docs", "modules");
const modulesIndexPath = path.join(modulesDir, "index.ts");

const manifestIds = [];
const manifestIdSet = new Set();
for (const entry of MODULE_MANIFEST) {
  if (manifestIdSet.has(entry.id)) {
    errors.push(`Duplicate module ID in src/modules/manifest.ts: ${entry.id}`);
  }
  manifestIdSet.add(entry.id);
  manifestIds.push(entry.id);
}

const indexIds = parseActiveModuleImports(modulesIndexPath);
const indexIdSet = new Set();
for (const id of indexIds) {
  if (indexIdSet.has(id)) {
    errors.push(`Duplicate module import in src/modules/index.ts: ${id}`);
  }
  indexIdSet.add(id);
}

for (const id of manifestIds) {
  if (!indexIdSet.has(id)) {
    errors.push(`Module "${id}" is in manifest.ts but missing from src/modules/index.ts`);
  }
  const mainPath = path.join(modulesDir, id, "main.ts");
  if (!fs.existsSync(mainPath)) {
    errors.push(`Module "${id}" is in manifest.ts but missing src/modules/${id}/main.ts`);
  }
}
for (const id of indexIds) {
  if (!manifestIdSet.has(id)) {
    errors.push(`Module "${id}" is imported in src/modules/index.ts but missing from manifest.ts`);
  }
}

const moduleDirs = fs
  .readdirSync(modulesDir, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name)
  .sort();

const docBasenames = fs
  .readdirSync(moduleDocsDir, { withFileTypes: true })
  .filter((d) => d.isFile() && d.name.endsWith(".md"))
  .map((d) => path.basename(d.name, ".md"))
  .sort();

const docSet = new Set(docBasenames);
const modSet = new Set(moduleDirs);

for (const id of manifestIdSet) {
  if (!modSet.has(id)) {
    errors.push(`Module "${id}" is in manifest.ts but missing directory src/modules/${id}/`);
  }
}
for (const name of moduleDirs) {
  if (!manifestIdSet.has(name)) {
    errors.push(`Directory src/modules/${name}/ is missing from src/modules/manifest.ts`);
  }
  if (!docSet.has(name)) {
    errors.push(`Missing module doc: docs/modules/${name}.md`);
  }
}
for (const name of docBasenames) {
  if (!modSet.has(name)) {
    errors.push(`Orphan module doc (no src/modules/${name}/): docs/modules/${name}.md`);
  }
}

// 2. Verify MainForm entry keys are unique and all bound via registerManifestMainForm
const declaredFormKeys = new Set();
for (const entry of MODULE_MANIFEST) {
  for (const meta of entry.mainForm) {
    if (declaredFormKeys.has(meta.key)) {
      errors.push(`Duplicate MainForm entry key in manifest.ts: ${meta.key}`);
    }
    declaredFormKeys.add(meta.key);
  }
}

const tsFiles = walkFiles(path.join(rootDir, "src"), (p) => p.endsWith(".ts"));
const boundFormKeys = new Set();
const bindRegex = /registerManifestMainForm\(\s*["']([^"']+)["']/g;

for (const tsFile of tsFiles) {
  const content = stripComments(fs.readFileSync(tsFile, "utf8"));
  const relTs = path.relative(rootDir, tsFile).replace(/\\/g, "/");
  for (const m of content.matchAll(bindRegex)) {
    const key = m[1];
    if (!declaredFormKeys.has(key)) {
      errors.push(`Unknown MainForm key "${key}" used in ${relTs}`);
    }
    if (boundFormKeys.has(key)) {
      errors.push(`MainForm key "${key}" bound multiple times (also in ${relTs})`);
    }
    boundFormKeys.add(key);
  }
}
for (const key of declaredFormKeys) {
  if (!boundFormKeys.has(key)) {
    errors.push(`MainForm key "${key}" in manifest.ts is not bound by registerManifestMainForm()`);
  }
}

// 3. Verify generated module table in docs/README.md matches manifest
const indexDocPath = path.join(rootDir, "docs", "README.md");
const indexDocText = fs.readFileSync(indexDocPath, "utf8");
const normalizedIndexDoc = indexDocText.replace(/\r\n/g, "\n");
const beginIdx = normalizedIndexDoc.indexOf(BEGIN_MARKER);
const endIdx = normalizedIndexDoc.indexOf(END_MARKER);
if (beginIdx === -1 || endIdx === -1 || endIdx <= beginIdx) {
  errors.push(`docs/README.md missing ${BEGIN_MARKER} ... ${END_MARKER} markers`);
} else {
  const actualTable = normalizedIndexDoc
    .slice(beginIdx + BEGIN_MARKER.length, endIdx)
    .trim();
  const expectedTable = renderModuleTableMarkdown(MODULE_MANIFEST).trim();
  if (actualTable !== expectedTable) {
    errors.push(
      "docs/README.md module table is out of sync with src/modules/manifest.ts (run: npm run docs:sync)",
    );
  }
}

// 4. Verify relative markdown links resolve to existing files
const mdFiles = [
  path.join(rootDir, "README.md"),
  indexDocPath,
  ...docBasenames.map((name) => path.join(moduleDocsDir, `${name}.md`)),
];

const linkRegex = /\]\((?!https?:\/\/|file:\/\/|#)([^)#]+)(?:#[^)]*)?\)/g;
for (const mdFile of mdFiles) {
  const content = fs.readFileSync(mdFile, "utf8");
  const relMd = path.relative(rootDir, mdFile).replace(/\\/g, "/");
  for (const match of content.matchAll(linkRegex)) {
    const linkTarget = match[1].trim();
    const resolved = path.resolve(path.dirname(mdFile), linkTarget);
    if (!fs.existsSync(resolved)) {
      errors.push(`Broken link in ${relMd}: ${linkTarget}`);
    }
  }
}

// 5. Verify registered commands appear in docs/README.md and module doc
const namespace = readNamespace();
const foundCommands = [];
const setNameRegex = /\.setName\(\s*["']([^"']+)["']/g;
const formCmdRegex = /registerPlayerFormCommand\s*\(\s*\{[^}]*?\bname\s*:\s*["']([^"']+)["']/gs;
const customItemRegex = /new\s+CustomItemBuilder\(\s*["']([^"']+)["']/g;

for (const tsFile of tsFiles) {
  const content = stripComments(fs.readFileSync(tsFile, "utf8"));
  const relTs = path.relative(rootDir, tsFile).replace(/\\/g, "/");
  const modMatch = /^src\/modules\/([^/]+)\//.exec(relTs);
  if (modMatch && !manifestIdSet.has(modMatch[1])) {
    continue;
  }

  const cmds = [];
  for (const m of content.matchAll(setNameRegex)) {
    cmds.push(m[1]);
  }
  for (const m of content.matchAll(formCmdRegex)) {
    cmds.push(m[1]);
  }
  for (const m of content.matchAll(customItemRegex)) {
    cmds.push(`customitem.${m[1]}`);
  }

  for (const cmd of cmds) {
    const fullCmd = `/${namespace}:${cmd}`;
    foundCommands.push({ fullCmd, relTs });

    const cmdPattern = new RegExp(escapeRegExp(fullCmd));
    if (!cmdPattern.test(indexDocText)) {
      errors.push(`docs/README.md missing command ${fullCmd} (from ${relTs})`);
    }

    if (modMatch) {
      const modDocPath = path.join(moduleDocsDir, `${modMatch[1]}.md`);
      if (fs.existsSync(modDocPath)) {
        const modDocText = fs.readFileSync(modDocPath, "utf8");
        if (!cmdPattern.test(modDocText)) {
          errors.push(
            `docs/modules/${modMatch[1]}.md missing command ${fullCmd} (from ${relTs})`,
          );
        }
      }
    }
  }
}

if (errors.length > 0) {
  console.error("Documentation check failed:");
  for (const err of errors) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

console.log(
  `Documentation check passed: ${MODULE_MANIFEST.length} manifest modules, ${boundFormKeys.size} MainForm bindings, ${mdFiles.length} markdown files, ${foundCommands.length} commands verified (namespace: ${namespace}).`,
);
