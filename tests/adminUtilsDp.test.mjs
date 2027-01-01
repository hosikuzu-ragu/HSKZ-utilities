import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  formatBytes,
  groupWorldDpEntries,
} from "../src/modules/AdminUtils/dpUtils.ts";

describe("AdminUtils dpUtils", () => {
  describe("groupWorldDpEntries", () => {
    it("groups chunked keys by logical key and sorts alphabetically", () => {
      const result = groupWorldDpEntries([
        "WAYPOINT_STORE:__chunk_1",
        "RESTRICTION_CONFIG",
        "WAYPOINT_STORE:__count",
        "WAYPOINT_STORE:__chunk_0",
        "CUSTOM:colon_key",
      ]);

      assert.deepEqual(result, [
        {
          key: "CUSTOM:colon_key",
          rawKeys: ["CUSTOM:colon_key"],
          isChunked: false,
        },
        {
          key: "RESTRICTION_CONFIG",
          rawKeys: ["RESTRICTION_CONFIG"],
          isChunked: false,
        },
        {
          key: "WAYPOINT_STORE",
          rawKeys: [
            "WAYPOINT_STORE:__chunk_1",
            "WAYPOINT_STORE:__count",
            "WAYPOINT_STORE:__chunk_0",
          ],
          isChunked: true,
        },
      ]);
    });

    it("marks entry as chunked even when plain legacy key also exists", () => {
      const result = groupWorldDpEntries([
        "MODERATION_BANS",
        "MODERATION_BANS:__count",
        "MODERATION_BANS:__chunk_0",
      ]);

      assert.deepEqual(result, [
        {
          key: "MODERATION_BANS",
          rawKeys: [
            "MODERATION_BANS",
            "MODERATION_BANS:__count",
            "MODERATION_BANS:__chunk_0",
          ],
          isChunked: true,
        },
      ]);
    });
  });

  describe("formatBytes", () => {
    it("formats bytes, kilobytes, and megabytes", () => {
      assert.equal(formatBytes(0), "0 B");
      assert.equal(formatBytes(512), "512 B");
      assert.equal(formatBytes(1024), "1.0 KB");
      assert.equal(formatBytes(1536), "1.5 KB");
      assert.equal(formatBytes(1024 * 1024), "1.00 MB");
      assert.equal(formatBytes(2.5 * 1024 * 1024), "2.50 MB");
    });
  });
});
