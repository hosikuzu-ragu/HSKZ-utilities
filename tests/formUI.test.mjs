import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  LABEL_INDENT,
  indentLabel,
  paginate,
  parseFiniteNumber,
} from "../src/utils/FormUI/pure.ts";

describe("FormUI pure helpers", () => {
  describe("indentLabel", () => {
    it("prefixes single and multi-line strings with LABEL_INDENT", () => {
      assert.equal(indentLabel("hello"), `${LABEL_INDENT}hello`);
      assert.equal(
        indentLabel("line1\nline2\n"),
        `${LABEL_INDENT}line1\n${LABEL_INDENT}line2\n${LABEL_INDENT}`,
      );
    });
  });

  describe("parseFiniteNumber", () => {
    it("parses valid finite numbers with surrounding whitespace", () => {
      assert.equal(parseFiniteNumber("0"), 0);
      assert.equal(parseFiniteNumber("  42.5  "), 42.5);
      assert.equal(parseFiniteNumber("-12.75"), -12.75);
      assert.equal(parseFiniteNumber("1e3"), 1000);
    });

    it("rejects empty, non-numeric, and non-finite inputs", () => {
      assert.equal(parseFiniteNumber(""), undefined);
      assert.equal(parseFiniteNumber("   "), undefined);
      assert.equal(parseFiniteNumber("abc"), undefined);
      assert.equal(parseFiniteNumber("NaN"), undefined);
      assert.equal(parseFiniteNumber("Infinity"), undefined);
      assert.equal(parseFiniteNumber("-Infinity"), undefined);
    });
  });

  describe("paginate", () => {
    it("handles empty input", () => {
      assert.deepEqual(paginate([], 0, 10), {
        pageItems: [],
        page: 0,
        totalPages: 1,
        totalItems: 0,
      });
      assert.deepEqual(paginate([], 5, 10), {
        pageItems: [],
        page: 0,
        totalPages: 1,
        totalItems: 0,
      });
    });

    it("slices pages and clamps out-of-range page numbers", () => {
      const items = ["a", "b", "c", "d", "e"];
      assert.deepEqual(paginate(items, 0, 2), {
        pageItems: ["a", "b"],
        page: 0,
        totalPages: 3,
        totalItems: 5,
      });
      assert.deepEqual(paginate(items, 2, 2), {
        pageItems: ["e"],
        page: 2,
        totalPages: 3,
        totalItems: 5,
      });
      assert.deepEqual(paginate(items, -3, 2), {
        pageItems: ["a", "b"],
        page: 0,
        totalPages: 3,
        totalItems: 5,
      });
      assert.deepEqual(paginate(items, 99, 2), {
        pageItems: ["e"],
        page: 2,
        totalPages: 3,
        totalItems: 5,
      });
    });

    it("guards against pageSize <= 0", () => {
      assert.deepEqual(paginate([1, 2, 3], 1, 0), {
        pageItems: [2],
        page: 1,
        totalPages: 3,
        totalItems: 3,
      });
    });
  });
});
