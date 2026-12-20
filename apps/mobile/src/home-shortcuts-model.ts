export type HomeShortcut = { id: string; name: string; placeId: string | null };
export type ShortcutVersion = { version: number; items: HomeShortcut[] };
export type ShortcutCache = {
  ownerId: string;
  baseVersion: number;
  items: HomeShortcut[];
  pending: boolean;
  conflict: ShortcutVersion | null;
};

export function initialShortcuts(places: { id: string; nickname: string }[]): HomeShortcut[] {
  return ["Home", "Work"].map((name) => {
    const matches = places.filter(
      (place) => place.nickname.trim().toLowerCase() === name.toLowerCase(),
    );
    return { id: name.toLowerCase(), name, placeId: matches.length === 1 ? matches[0].id : null };
  });
}

export function validShortcuts(value: unknown): value is HomeShortcut[] {
  if (!Array.isArray(value) || value.length > 30) return false;
  const ids = new Set<string>();
  for (const item of value) {
    if (
      !item ||
      typeof item !== "object" ||
      typeof item.id !== "string" ||
      !item.id.trim() ||
      item.id.length > 100 ||
      ids.has(item.id) ||
      typeof item.name !== "string" ||
      !item.name.trim() ||
      item.name.length > 60 ||
      !(item.placeId === null || typeof item.placeId === "string")
    )
      return false;
    ids.add(item.id);
  }
  return true;
}

export function parseShortcutCache(raw: string, ownerId: string): ShortcutCache | null {
  try {
    const data = JSON.parse(raw) as ShortcutCache;
    if (
      !data ||
      data.ownerId !== ownerId ||
      !Number.isSafeInteger(data.baseVersion) ||
      data.baseVersion < 0 ||
      typeof data.pending !== "boolean" ||
      !validShortcuts(data.items) ||
      !(
        data.conflict === null ||
        (data.conflict &&
          Number.isSafeInteger(data.conflict.version) &&
          data.conflict.version >= 0 &&
          validShortcuts(data.conflict.items))
      )
    )
      return null;
    return data;
  } catch {
    return null;
  }
}

export function compareRemote(cache: ShortcutCache, remote: ShortcutVersion): ShortcutCache {
  if (cache.pending && remote.version !== cache.baseVersion) {
    if (JSON.stringify(cache.items) === JSON.stringify(remote.items)) {
      return { ...cache, baseVersion: remote.version, pending: false, conflict: null };
    }
    return { ...cache, conflict: remote };
  }
  return cache.pending
    ? { ...cache, conflict: null }
    : { ...cache, baseVersion: remote.version, items: remote.items, conflict: null };
}

export function resolveShortcutConflict(
  cache: ShortcutCache,
  choice: "local" | "remote",
): ShortcutCache {
  if (!cache.conflict) return cache;
  return {
    ...cache,
    baseVersion: cache.conflict.version,
    items: choice === "remote" ? cache.conflict.items : cache.items,
    pending: choice === "local",
    conflict: null,
  };
}
