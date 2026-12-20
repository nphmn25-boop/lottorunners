import { describe, expect, it } from "vitest";
import { HomeShortcutsController } from "../../apps/mobile/src/home-shortcuts-controller";
import type {
  HomeShortcut,
  ShortcutCache,
  ShortcutVersion,
} from "../../apps/mobile/src/home-shortcuts-model";

function fixture() {
  const disk = new Map<string, string>();
  let remote: ShortcutVersion | null = null;
  let fail = false;
  let latest: ShortcutCache | null = null;
  let error = "";
  const storage = {
    read: async (owner: string) => disk.get(owner) ?? null,
    write: async (owner: string, data: string) => {
      disk.set(owner, data);
    },
  };
  const server = {
    read: async () => {
      if (fail) throw Error("offline");
      return remote;
    },
    save: async (expected: number, items: HomeShortcut[]) => {
      if (fail) throw Error("offline");
      if ((remote?.version ?? 0) !== expected) return { ...remote!, applied: false };
      remote = { version: expected + 1, items };
      return { ...remote, applied: true };
    },
  };
  const controller = new HomeShortcutsController("a", storage, server, (value, _busy, message) => {
    latest = value;
    error = message;
  });
  return {
    controller,
    storage,
    server,
    get latest() {
      return latest;
    },
    get error() {
      return error;
    },
    setFail: (value: boolean) => {
      fail = value;
    },
    setRemote: (value: ShortcutVersion) => {
      remote = value;
    },
  };
}

describe("shortcut offline sync", () => {
  it("persists offline edits across restart and retries them", async () => {
    const f = fixture();
    await f.controller.initialize(true, []);
    await f.controller.edit(() => [], false);
    expect(f.latest).toMatchObject({ items: [], pending: true });
    let restored: ShortcutCache | null = null;
    const restarted = new HomeShortcutsController("a", f.storage, f.server, (value) => {
      restored = value;
    });
    await restarted.initialize(false, []);
    expect(restored).toMatchObject({ items: [], pending: true });
    await restarted.sync();
    expect(restored).toMatchObject({ items: [], pending: false, baseVersion: 1 });
  });
  it("keeps pending changes when sync fails and offers them again", async () => {
    const f = fixture();
    await f.controller.initialize(true, []);
    f.setFail(true);
    await f.controller.edit((items) => items.slice(0, 1), true);
    expect(f.latest).toMatchObject({ pending: true });
    expect(f.error).toContain("Try again");
    f.setFail(false);
    await f.controller.sync();
    expect(f.latest).toMatchObject({ pending: false, baseVersion: 1 });
  });
  it("preserves local and remote choices when versions conflict", async () => {
    const f = fixture();
    await f.controller.initialize(true, []);
    await f.controller.edit(() => [], false);
    const remote = { version: 1, items: [{ id: "x", name: "Gym", placeId: null }] };
    f.setRemote(remote);
    await f.controller.sync();
    expect(f.latest).toMatchObject({ items: [], pending: true, conflict: remote });
    await f.controller.resolve("local", true);
    expect(f.latest).toMatchObject({ items: [], pending: false, baseVersion: 2, conflict: null });
  });
});
