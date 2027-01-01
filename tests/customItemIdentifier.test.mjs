import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildCustomItemDisplayName,
  matchCustomItem,
  stampCustomItem,
} from "../src/core/CustomItemManager/identifier.ts";

function makeFakeItem(initialLore = [], nameTag = undefined) {
  let lore = [...initialLore];
  return {
    nameTag,
    getLore() {
      return [...lore];
    },
    setLore(next = []) {
      lore = [...next];
    },
  };
}

describe("CustomItemManager identifier (lore)", () => {
  describe("buildCustomItemDisplayName", () => {
    it("defaults to gold-prefixed name and respects custom displayName", () => {
      assert.equal(buildCustomItemDisplayName("teleporter"), "§6teleporter");
      assert.equal(
        buildCustomItemDisplayName("teleporter", "§bWarp Compass"),
        "§bWarp Compass",
      );
    });
  });

  describe("stampCustomItem", () => {
    it("sets display name and prepends item name to lore[0]", () => {
      const item = makeFakeItem(["Right-click to stop"]);
      const stamped = stampCustomItem(item, "superAxe");

      assert.equal(stamped, item);
      assert.equal(item.nameTag, "§6superAxe");
      assert.deepEqual(item.getLore(), ["superAxe", "Right-click to stop"]);
    });

    it("stamps items with empty lore and custom displayName", () => {
      const item = makeFakeItem();
      stampCustomItem(item, "mainMenu", "Menu Book");

      assert.equal(item.nameTag, "Menu Book");
      assert.deepEqual(item.getLore(), ["mainMenu"]);
    });

    it("does not duplicate lore[0] when stamped again", () => {
      const item = makeFakeItem(["superAxe", "Right-click to stop"]);
      stampCustomItem(item, "superAxe");

      assert.deepEqual(item.getLore(), ["superAxe", "Right-click to stop"]);
    });
  });

  describe("matchCustomItem", () => {
    it("matches only when lore[0] equals the item name", () => {
      assert.equal(matchCustomItem(makeFakeItem(["marker"]), "marker"), true);
      assert.equal(
        matchCustomItem(makeFakeItem(["marker", "extra"]), "marker"),
        true,
      );
      assert.equal(
        matchCustomItem(makeFakeItem(["other", "marker"]), "marker"),
        false,
      );
      assert.equal(matchCustomItem(makeFakeItem(["marker2"]), "marker"), false);
      assert.equal(matchCustomItem(makeFakeItem([]), "marker"), false);
      assert.equal(matchCustomItem(undefined, "marker"), false);
    });
  });
});
