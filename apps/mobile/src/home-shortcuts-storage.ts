import * as SecureStore from "expo-secure-store";
import { db } from "./supabase";
import { validShortcuts, type HomeShortcut, type ShortcutVersion } from "./home-shortcuts-model";

function key(ownerId: string) {
  if (!/^[a-zA-Z0-9-]+$/.test(ownerId)) throw new Error("Invalid account");
  return `home-shortcuts-${ownerId}`;
}
export const shortcutStorage = {
  read: (ownerId: string) => SecureStore.getItemAsync(key(ownerId)),
  write: (ownerId: string, value: string) =>
    SecureStore.setItemAsync(key(ownerId), value, {
      keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    }),
};

function version(value: unknown): ShortcutVersion {
  if (!value || typeof value !== "object") throw new Error("Invalid shortcut response");
  const row = value as { version?: unknown; items?: unknown };
  if (
    !Number.isSafeInteger(row.version) ||
    (row.version as number) < 0 ||
    !validShortcuts(row.items)
  ) {
    throw new Error("Invalid shortcut response");
  }
  return { version: row.version as number, items: row.items };
}

export function shortcutRemote(ownerId: string) {
  return {
    async read(): Promise<ShortcutVersion | null> {
      if (!db) throw new Error("Not connected");
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 15000);
      try {
        const { data, error } = await db
          .from("customer_home_shortcuts")
          .select("version,items")
          .eq("user_id", ownerId)
          .abortSignal(controller.signal)
          .maybeSingle();
        if (error) throw error;
        return data ? version(data) : null;
      } finally {
        clearTimeout(timer);
      }
    },
    async save(expected: number, items: HomeShortcut[]) {
      if (!db) throw new Error("Not connected");
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 15000);
      try {
        const { data, error } = await db
          .rpc("save_customer_home_shortcuts", {
            p_owner_id: ownerId,
            p_expected_version: expected,
            p_items: items,
          })
          .abortSignal(controller.signal);
        if (error || !data || typeof data !== "object" || typeof data.applied !== "boolean") {
          throw error ?? new Error("Invalid shortcut response");
        }
        return { ...version(data), applied: data.applied as boolean };
      } finally {
        clearTimeout(timer);
      }
    },
  };
}
