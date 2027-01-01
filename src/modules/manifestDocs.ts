import { MODULE_MANIFEST } from "./manifest.ts";
import type { ModuleMainFormMeta, ModuleManifestEntry } from "./manifest.ts";

export function escapeMarkdownTableCell(value: string): string {
  return value.replace(/\|/g, "\\|").replace(/\r?\n/g, "<br>");
}

export function formatMainFormSummary(
  mainForm: readonly ModuleMainFormMeta[],
): string {
  if (mainForm.length === 0) return "未登録";
  return mainForm
    .map((meta) => `\`${meta.category}\` (${meta.order})`)
    .join(" / ");
}

export function renderModuleTableMarkdown(
  manifest: readonly ModuleManifestEntry[] = MODULE_MANIFEST,
): string {
  const lines = [
    "| モジュール | 概要 | MainForm | 主なコマンド | DP |",
    "| :--- | :--- | :--- | :--- | :--- |",
  ];

  for (const entry of manifest) {
    const moduleLink = `[${entry.id}](./modules/${entry.id}.md)`;
    const summary = escapeMarkdownTableCell(entry.summary);
    const mainForm = formatMainFormSummary(entry.mainForm);
    const commands = escapeMarkdownTableCell(entry.commandsSummary);
    const dp = escapeMarkdownTableCell(entry.dpSummary);
    lines.push(`| ${moduleLink} | ${summary} | ${mainForm} | ${commands} | ${dp} |`);
  }

  return lines.join("\n");
}
