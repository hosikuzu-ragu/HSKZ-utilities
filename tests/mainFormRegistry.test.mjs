import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { MainFormRegistry } from "../src/core/MainForm/registry.ts";

const noop = async () => {};

describe("MainFormRegistry", () => {
  it("groups by category order, filters by permission, and sorts by order then title", () => {
    const registry = new MainFormRegistry();
    registry.register({
      title: "Zeta Admin",
      requiredPermissionLevel: 2,
      callback: noop,
      active: true,
      category: "admin",
      order: 20,
    });
    registry.register({
      title: "Alpha Admin",
      requiredPermissionLevel: 2,
      callback: noop,
      active: true,
      category: "admin",
      order: 20,
    });
    registry.register({
      title: "Palette",
      requiredPermissionLevel: 0,
      callback: noop,
      active: true,
      category: "tools",
      order: 10,
    });
    registry.register({
      title: "Default Bucket",
      requiredPermissionLevel: 0,
      callback: noop,
      active: true,
    });
    registry.register({
      title: "Waypoints",
      requiredPermissionLevel: 0,
      callback: noop,
      active: true,
      category: "general",
      order: 10,
    });

    const userSections = registry.getSectionsForPermission(0);
    assert.deepEqual(
      userSections.map((s) => ({
        key: s.key,
        label: s.label,
        titles: s.items.map((i) => i.title),
      })),
      [
        { key: "general", label: "General", titles: ["Waypoints", "Default Bucket"] },
        { key: "tools", label: "Tools", titles: ["Palette"] },
      ],
    );

    const adminSections = registry.getSectionsForPermission(2);
    assert.deepEqual(
      adminSections.map((s) => ({
        key: s.key,
        titles: s.items.map((i) => i.title),
      })),
      [
        { key: "general", titles: ["Waypoints", "Default Bucket"] },
        { key: "tools", titles: ["Palette"] },
        { key: "admin", titles: ["Alpha Admin", "Zeta Admin"] },
      ],
    );
  });

  it("supports disable, enable, and unregister handles", () => {
    const registry = new MainFormRegistry();
    const handle = registry.register({
      title: "Sample",
      requiredPermissionLevel: 0,
      callback: noop,
      active: true,
      category: "general",
      order: 1,
    });

    handle.disable();
    assert.equal(registry.getSectionsForPermission(0)[0].items[0].active, false);

    handle.enable();
    assert.equal(registry.getSectionsForPermission(0)[0].items[0].active, true);

    handle.unregister();
    assert.deepEqual(registry.getSectionsForPermission(0), []);
  });
});
