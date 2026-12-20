import { describe, expect, it } from "vitest";
import {
  compareRemote,
  initialShortcuts,
  parseShortcutCache,
  resolveShortcutConflict,
  validShortcuts,
} from "../../apps/mobile/src/home-shortcuts-model";

describe("home shortcuts", () => {
  it("links defaults only to unambiguous saved-place names", () => {
    expect(
      initialShortcuts([
        { id: "a", nickname: " HOME " },
        { id: "b", nickname: "home" },
        { id: "c", nickname: "Work" },
      ]),
    ).toEqual([
      { id: "home", name: "Home", placeId: null },
      { id: "work", name: "Work", placeId: "c" },
    ]);
  });
  it("preserves empty lists and rejects another account's cache", () => {
    const data = { ownerId: "a", baseVersion: 2, items: [], pending: true, conflict: null };
    expect(parseShortcutCache(JSON.stringify(data), "a")).toEqual(data);
    expect(parseShortcutCache(JSON.stringify(data), "b")).toBeNull();
    expect(
      validShortcuts([
        { id: "x", name: "Gym", placeId: null },
        { id: "x", name: "Work", placeId: null },
      ]),
    ).toBe(false);
  });
  it("retains both versions on conflict and resolves either choice", () => {
    const cache = {
      ownerId: "a",
      baseVersion: 2,
      items: [{ id: "x", name: "Gym", placeId: null }],
      pending: true,
      conflict: null,
    };
    const remote = { version: 3, items: [{ id: "x", name: "Work", placeId: null }] };
    const conflict = compareRemote(cache, remote);
    expect(conflict.conflict).toEqual(remote);
    expect(resolveShortcutConflict(conflict, "local")).toMatchObject({
      baseVersion: 3,
      items: cache.items,
      pending: true,
      conflict: null,
    });
    expect(resolveShortcutConflict(conflict, "remote")).toMatchObject({
      baseVersion: 3,
      items: remote.items,
      pending: false,
      conflict: null,
    });
  });
  it("recognizes a successful write whose response was lost", () => {
    const cache = { ownerId: "a", baseVersion: 2, items: [], pending: true, conflict: null };
    expect(compareRemote(cache, { version: 3, items: [] })).toMatchObject({
      baseVersion: 3,
      pending: false,
      conflict: null,
    });
  });
});
