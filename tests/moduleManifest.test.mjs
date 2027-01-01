import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  MAIN_FORM_META_MAP,
  MODULE_MANIFEST,
  getMainFormMeta,
} from "../src/modules/manifest.ts";
import {
  escapeMarkdownTableCell,
  formatMainFormSummary,
  renderModuleTableMarkdown,
} from "../src/modules/manifestDocs.ts";

describe("module manifest", () => {
  it("has unique module IDs and unique MainForm entry keys", () => {
    const ids = MODULE_MANIFEST.map((entry) => entry.id);
    assert.equal(new Set(ids).size, ids.length);

    const keys = MODULE_MANIFEST.flatMap((entry) =>
      entry.mainForm.map((meta) => meta.key),
    );
    assert.equal(new Set(keys).size, keys.length);
    assert.equal(MAIN_FORM_META_MAP.size, keys.length);
  });

  it("resolves MainForm metadata by key", () => {
    const wpBrowse = getMainFormMeta("Waypoint.browse");
    assert.deepEqual(wpBrowse, {
      key: "Waypoint.browse",
      title: "Waypoints",
      category: "general",
      order: 10,
      permission: "Any",
    });

    const wpEditor = getMainFormMeta("Waypoint.editor");
    assert.equal(wpEditor.permission, "Admin");
    assert.equal(wpEditor.category, "admin");
  });
});

describe("manifestDocs helpers", () => {
  it("escapes pipes and newlines in table cells", () => {
    assert.equal(escapeMarkdownTableCell("a | b\nc"), "a \\| b<br>c");
    assert.equal(escapeMarkdownTableCell("a|b|c"), "a\\|b\\|c");
  });

  it("formats MainForm summary for 0, 1, and multiple entries", () => {
    assert.equal(formatMainFormSummary([]), "未登録");
    assert.equal(
      formatMainFormSummary([
        {
          key: "Timer.main",
          title: "Timer",
          category: "admin",
          order: 80,
          permission: "Admin",
        },
      ]),
      "`admin` (80)",
    );
    assert.equal(
      formatMainFormSummary([
        {
          key: "Waypoint.browse",
          title: "Waypoints",
          category: "general",
          order: 10,
          permission: "Any",
        },
        {
          key: "Waypoint.editor",
          title: "Waypoints Editor",
          category: "admin",
          order: 10,
          permission: "Admin",
        },
      ]),
      "`general` (10) / `admin` (10)",
    );
  });

  it("renders markdown table with escaped pipe characters", () => {
    const table = renderModuleTableMarkdown([
      {
        id: "Demo",
        summary: "A | B",
        mainForm: [],
        commandsSummary: "`/cmd [a|b]`",
        dpSummary: "World | Player",
      },
    ]);

    assert.equal(
      table,
      [
        "| モジュール | 概要 | MainForm | 主なコマンド | DP |",
        "| :--- | :--- | :--- | :--- | :--- |",
        "| [Demo](./modules/Demo.md) | A \\| B | 未登録 | `/cmd [a\\|b]` | World \\| Player |",
      ].join("\n"),
    );
  });
});
