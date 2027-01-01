import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  isValidRgb,
  sanitizeSerializedItem,
} from "../src/modules/ItemPalette/sanitize.ts";

describe("ItemPalette sanitize", () => {
  describe("isValidRgb", () => {
    it("accepts finite rgb objects and rejects invalid inputs", () => {
      assert.equal(isValidRgb({ red: 0, green: 0.5, blue: 1 }), true);
      assert.equal(isValidRgb({ red: 0, green: Number.NaN, blue: 1 }), false);
      assert.equal(isValidRgb({ red: 0, green: 0.5 }), false);
      assert.equal(isValidRgb(null), false);
    });
  });

  describe("sanitizeSerializedItem", () => {
    it("returns null for non-records or missing/empty typeId", () => {
      assert.equal(sanitizeSerializedItem(null), null);
      assert.equal(sanitizeSerializedItem([]), null);
      assert.equal(sanitizeSerializedItem({}), null);
      assert.equal(sanitizeSerializedItem({ typeId: "" }), null);
      assert.equal(sanitizeSerializedItem({ typeId: 123 }), null);
    });

    it("normalizes minimal valid item and clamps amount", () => {
      assert.deepEqual(sanitizeSerializedItem({ typeId: "minecraft:stone" }), {
        typeId: "minecraft:stone",
        amount: 1,
      });
      assert.deepEqual(
        sanitizeSerializedItem({ typeId: "minecraft:stone", amount: 0 }),
        { typeId: "minecraft:stone", amount: 1 },
      );
      assert.deepEqual(
        sanitizeSerializedItem({ typeId: "minecraft:stone", amount: 12.6 }),
        { typeId: "minecraft:stone", amount: 13 },
      );
      assert.deepEqual(
        sanitizeSerializedItem({
          typeId: "minecraft:stone",
          amount: Number.POSITIVE_INFINITY,
        }),
        { typeId: "minecraft:stone", amount: 1 },
      );
    });

    it("sanitizes optional metadata fields and drops invalid entries", () => {
      const sanitized = sanitizeSerializedItem({
        typeId: "minecraft:leather_helmet",
        amount: 1,
        nameTag: "Guard Hat",
        lore: ["Line 1", 42, null, "Line 2"],
        keepOnDeath: true,
        lockMode: "slot",
        damage: 3.7,
        enchantments: [
          { id: "unbreaking", level: 0 },
          { id: "", level: 3 },
          { id: "mending", level: 1.4 },
          { id: "bad", level: Number.NaN },
          null,
        ],
        dyeColor: { red: 0.2, green: 0.4, blue: 0.8 },
      });

      assert.deepEqual(sanitized, {
        typeId: "minecraft:leather_helmet",
        amount: 1,
        nameTag: "Guard Hat",
        lore: ["Line 1", "Line 2"],
        keepOnDeath: true,
        lockMode: "slot",
        damage: 4,
        enchantments: [
          { id: "unbreaking", level: 1 },
          { id: "mending", level: 1 },
        ],
        dyeColor: { red: 0.2, green: 0.4, blue: 0.8 },
      });
    });

    it("accepts inventory lockMode and omits invalid lockMode, damage, lore, dyeColor", () => {
      assert.deepEqual(
        sanitizeSerializedItem({
          typeId: "minecraft:stick",
          lockMode: "inventory",
        }),
        {
          typeId: "minecraft:stick",
          amount: 1,
          lockMode: "inventory",
        },
      );

      assert.deepEqual(
        sanitizeSerializedItem({
          typeId: "minecraft:stick",
          nameTag: "",
          lore: [1, 2],
          keepOnDeath: false,
          lockMode: "none",
          damage: 0,
          enchantments: [{ id: "", level: 1 }],
          dyeColor: { red: 1, green: Number.NaN, blue: 0 },
        }),
        {
          typeId: "minecraft:stick",
          amount: 1,
        },
      );
    });
  });
});
