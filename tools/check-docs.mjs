import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");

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

const errors = [];

// 1. Verify src/modules/ directories match docs/modules/*.md exactly
const modulesDir = path.join(rootDir, "src", "modules");
const moduleDocsDir = path.join(rootDir, "docs", "modules");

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

for (const name of moduleDirs) {
  if (!docSet.has(name)) {
    errors.push(`Missing module doc: docs/modules/${name}.md`);
  }
}
for (const name of docBasenames) {
  if (!modSet.has(name)) {
    errors.push(`Orphan module doc (no src/modules/${name}/): docs/modules/${name}.md`);
  }
}

// 2. Verify relative markdown links resolve to existing files
const mdFiles = [
  path.join(rootDir, "README.md"),
  path.join(rootDir, "docs", "README.md"),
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

// 3. Verify registered commands appear in docs/README.md and module doc
const namespace = readNamespace();
const indexDocPath = path.join(rootDir, "docs", "README.md");
const indexDocText = fs.readFileSync(indexDocPath, "utf8");
const tsFiles = walkFiles(path.join(rootDir, "src"), (p) => p.endsWith(".ts"));

const foundCommands = [];
const setNameRegex = /\.setName\(\s*["']([^"']+)["']/g;
const formCmdRegex = /registerPlayerFormCommand\s*\(\s*\{[^}]*?\bname\s*:\s*["']([^"']+)["']/gs;
const customItemRegex = /new\s+CustomItemBuilder\(\s*["']([^"']+)["']/g;

for (const tsFile of tsFiles) {
  const content = fs.readFileSync(tsFile, "utf8");
  const relTs = path.relative(rootDir, tsFile).replace(/\\/g, "/");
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

    const modMatch = /^src\/modules\/([^/]+)\//.exec(relTs);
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
  `Documentation check passed: ${moduleDirs.length} modules, ${mdFiles.length} markdown files, ${foundCommands.length} commands verified (namespace: ${namespace}).`,
);
