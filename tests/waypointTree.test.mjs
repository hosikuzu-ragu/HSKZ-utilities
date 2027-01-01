import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildPathInStore,
  buildTreeLinesInStore,
  canAccessInStore,
  countDescendantsInStore,
  countVisibleChildrenInStore,
  getEffectivePermissionInStore,
  getValidMoveTargetsInStore,
  hasDuplicateSibling,
  isDescendantOf,
  listChildrenInStore,
  parsePathSegments,
  resolvePathInStore,
  searchNodesInStore,
} from "../src/modules/Waypoint/treePure.ts";

function makeFolder(id, name, parentId = null, permission = "any") {
  return {
    id,
    type: "folder",
    name,
    parentId,
    permission,
    createdAt: 0,
    createdBy: "tester",
  };
}

function makeWaypoint(
  id,
  name,
  parentId = null,
  permission = "any",
  description = "",
  dimensionId = "minecraft:overworld",
  location = { x: 1, y: 2, z: 3 },
) {
  return {
    id,
    type: "waypoint",
    name,
    parentId,
    permission,
    dimensionId,
    location,
    rotation: { x: 0, y: 0 },
    description,
    createdAt: 0,
    createdBy: "tester",
  };
}

function makeSampleStore() {
  return {
    version: 1,
    nextId: 10,
    nodes: {
      f_pub: makeFolder("f_pub", "public", null, "any"),
      f_sub: makeFolder("f_sub", "bases", "f_pub", "any"),
      f_adm: makeFolder("f_adm", "staff", null, "admin"),
      f_adm_sub: makeFolder("f_adm_sub", "nested", "f_adm", "any"),
      w_spawn: makeWaypoint("w_spawn", "spawn", null, "any", "Main spawn"),
      w_home: makeWaypoint("w_home", "home", "f_sub", "any", "Starter base"),
      w_vault: makeWaypoint(
        "w_vault",
        "vault",
        "f_adm_sub",
        "any",
        "Secret stash",
        "minecraft:nether",
        { x: 10.2, y: 64, z: -20.8 },
      ),
      w_root_adm: makeWaypoint("w_root_adm", "debug", null, "admin"),
    },
  };
}

describe("Waypoint treePure", () => {
  describe("parsePathSegments", () => {
    it("parses root and normalized segments", () => {
      assert.deepEqual(parsePathSegments(""), { ok: true, segments: [] });
      assert.deepEqual(parsePathSegments(" / "), { ok: true, segments: [] });
      assert.deepEqual(parsePathSegments("/public//bases/home/"), {
        ok: true,
        segments: ["public", "bases", "home"],
      });
    });

    it("rejects dot segments and overly long names", () => {
      assert.equal(parsePathSegments("/public/./a").ok, false);
      assert.equal(parsePathSegments("/public/../a").ok, false);
      assert.equal(parsePathSegments(`/${"a".repeat(49)}`).ok, false);
    });
  });

  describe("permissions and cycle safety", () => {
    it("inherits admin permission from ancestor folders", () => {
      const store = makeSampleStore();
      assert.equal(getEffectivePermissionInStore(store, "w_home"), "any");
      assert.equal(getEffectivePermissionInStore(store, "w_vault"), "admin");
      assert.equal(canAccessInStore(store, "w_vault", false), false);
      assert.equal(canAccessInStore(store, "w_vault", true), true);
    });

    it("terminates safely on cyclic parent references", () => {
      const cyclic = {
        version: 1,
        nextId: 3,
        nodes: {
          a: makeFolder("a", "A", "b", "any"),
          b: makeFolder("b", "B", "a", "any"),
        },
      };
      assert.equal(getEffectivePermissionInStore(cyclic, "a"), "any");
      assert.equal(isDescendantOf(cyclic, "a", "c"), false);
      assert.equal(isDescendantOf(cyclic, "a", "b"), true);
      assert.equal(buildPathInStore(cyclic, "a"), "/B/A");
    });
  });

  describe("paths, siblings, and resolution", () => {
    it("builds paths and detects case-insensitive duplicate siblings", () => {
      const store = makeSampleStore();
      assert.equal(buildPathInStore(store, null), "/");
      assert.equal(buildPathInStore(store, "w_home"), "/public/bases/home");
      assert.equal(hasDuplicateSibling(store, null, "SPAWN"), true);
      assert.equal(hasDuplicateSibling(store, null, "SPAWN", "w_spawn"), false);
      assert.equal(hasDuplicateSibling(store, "f_pub", "spawn"), false);
    });

    it("resolves paths with permission checks and non-folder error", () => {
      const store = makeSampleStore();
      assert.deepEqual(resolvePathInStore(store, "/", false), {
        ok: true,
        node: null,
      });
      assert.equal(
        resolvePathInStore(store, "/PUBLIC/BASES/HOME", false).ok,
        true,
      );
      assert.equal(
        resolvePathInStore(store, "/staff/nested/vault", false).ok,
        false,
      );
      assert.equal(
        resolvePathInStore(store, "/staff/nested/vault", true).ok,
        true,
      );
      const nonFolder = resolvePathInStore(store, "/spawn/child", true);
      assert.equal(nonFolder.ok, false);
      assert.match(nonFolder.error, /Not a folder/);
    });
  });

  describe("listing, tree, search, descendants, and move targets", () => {
    it("lists visible children sorted by folders then waypoints", () => {
      const store = makeSampleStore();
      const userRoot = listChildrenInStore(store, null, false);
      assert.deepEqual(
        userRoot.folders.map((f) => f.name),
        ["public"],
      );
      assert.deepEqual(
        userRoot.waypoints.map((w) => w.name),
        ["spawn"],
      );
      assert.equal(countVisibleChildrenInStore(store, "f_pub", false), 1);

      const adminRoot = listChildrenInStore(store, null, true);
      assert.deepEqual(
        adminRoot.folders.map((f) => f.name),
        ["public", "staff"],
      );
      assert.deepEqual(
        adminRoot.waypoints.map((w) => w.name),
        ["debug", "spawn"],
      );
    });

    it("renders tree lines and respects maxLines truncation", () => {
      const store = makeSampleStore();
      const full = buildTreeLinesInStore(store, null, true);
      assert.equal(full[0], "/");
      assert.ok(full.some((line) => line.includes("[DIR] staff [ADMIN]")));
      assert.ok(full.some((line) => line.includes("[WP] vault (Nether 10, 64, -21)")));
      assert.equal(full[full.length - 1], "4 folder(s), 4 waypoint(s)");

      const truncated = buildTreeLinesInStore(store, null, true, 2);
      assert.ok(truncated.some((line) => line.startsWith("...and ")));
      assert.equal(truncated[truncated.length - 1], "4 folder(s), 4 waypoint(s)");
    });

    it("searches by name, path, or description with permission filtering", () => {
      const store = makeSampleStore();
      assert.deepEqual(
        searchNodesInStore(store, "secret", false).waypoints,
        [],
      );
      assert.deepEqual(
        searchNodesInStore(store, "secret", true).waypoints.map((w) => w.id),
        ["w_vault"],
      );
      assert.deepEqual(
        searchNodesInStore(store, "bases/home", false).waypoints.map((w) => w.id),
        ["w_home"],
      );
    });

    it("counts descendants and computes valid move targets", () => {
      const store = makeSampleStore();
      assert.deepEqual(countDescendantsInStore(store, "f_adm"), {
        folders: 1,
        waypoints: 1,
      });
      assert.deepEqual(
        getValidMoveTargetsInStore(store, "f_pub").map((t) => t.path),
        ["/staff", "/staff/nested"],
      );
      assert.deepEqual(
        getValidMoveTargetsInStore(store, "w_home").map((t) => t.path),
        ["/", "/public", "/staff", "/staff/nested"],
      );
      assert.deepEqual(getValidMoveTargetsInStore(store, "missing"), []);
    });
  });
});
