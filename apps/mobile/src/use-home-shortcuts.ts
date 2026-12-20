import { useEffect, useRef, useState } from "react";
import { HomeShortcutsController } from "./home-shortcuts-controller";
import type { HomeShortcut, ShortcutCache } from "./home-shortcuts-model";
import { shortcutRemote, shortcutStorage } from "./home-shortcuts-storage";

export function useHomeShortcuts(
  ownerId: string | undefined,
  online: boolean,
  places: { id: string; nickname: string }[],
  placesLoaded: boolean,
) {
  const [cache, setCache] = useState<ShortcutCache | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const current = useRef<HomeShortcutsController | null>(null);
  const placeRef = useRef(places);
  placeRef.current = places;

  useEffect(() => {
    setCache(null);
    setError("");
    if (!ownerId) return;
    const controller = new HomeShortcutsController(
      ownerId,
      shortcutStorage,
      shortcutRemote(ownerId),
      (next, working, message) => {
        setCache(next);
        setBusy(working);
        setError(message);
      },
    );
    current.current = controller;
    return () => {
      current.current = null;
      controller.dispose();
    };
  }, [ownerId]);

  useEffect(() => {
    if (ownerId && current.current && (!online || placesLoaded)) {
      void current.current.initialize(online, placeRef.current).catch(() => {});
    }
  }, [ownerId, online, placesLoaded]);

  useEffect(() => {
    if (!ownerId || !online || !placesLoaded || !error || busy || cache?.conflict) return;
    const timer = setTimeout(() => {
      const controller = current.current;
      if (!controller) return;
      const retry = cache ? controller.sync() : controller.initialize(true, placeRef.current);
      void retry.catch(() => {});
    }, 30000);
    return () => clearTimeout(timer);
  }, [ownerId, online, placesLoaded, error, busy, cache]);

  const active = () => {
    if (!current.current) throw Error("Shortcuts are not available.");
    return current.current;
  };
  return {
    cache,
    busy,
    error,
    edit: (change: (items: HomeShortcut[]) => HomeShortcut[]) => active().edit(change, online),
    retry: () => (cache ? active().sync() : active().initialize(online, placeRef.current)),
    resolve: (choice: "local" | "remote") => active().resolve(choice, online),
  };
}
