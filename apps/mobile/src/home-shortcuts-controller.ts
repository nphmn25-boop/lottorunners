import {
  compareRemote,
  initialShortcuts,
  parseShortcutCache,
  resolveShortcutConflict,
  validShortcuts,
  type HomeShortcut,
  type ShortcutCache,
  type ShortcutVersion,
} from "./home-shortcuts-model";

type Storage = {
  read(ownerId: string): Promise<string | null>;
  write(ownerId: string, value: string): Promise<void>;
};
type Remote = {
  read(): Promise<ShortcutVersion | null>;
  save(expected: number, items: HomeShortcut[]): Promise<ShortcutVersion & { applied: boolean }>;
};
type Listener = (value: ShortcutCache | null, busy: boolean, error: string) => void;

function syncError(error: unknown): string {
  if (
    error &&
    typeof error === "object" &&
    "message" in error &&
    typeof error.message === "string" &&
    error.message.includes("invalid_saved_place")
  ) {
    return "A linked address is no longer available. Refresh saved addresses, then choose a new address.";
  }
  return "Changes could not sync. Try again.";
}

/** Serializes edits and network writes so an acknowledged version never drops a newer edit. */
export class HomeShortcutsController {
  private value: ShortcutCache | null = null;
  private busy = false;
  private error = "";
  private tail: Promise<void> = Promise.resolve();
  private disposed = false;

  constructor(
    private ownerId: string,
    private storage: Storage,
    private remote: Remote,
    private listener: Listener,
  ) {}

  dispose() {
    this.disposed = true;
  }
  private emit() {
    if (!this.disposed) this.listener(this.value, this.busy, this.error);
  }
  private serial(work: () => Promise<void>) {
    const run = this.tail.then(async () => {
      if (this.disposed) return;
      this.busy = true;
      this.error = "";
      this.emit();
      try {
        await work();
      } catch (error) {
        this.error = syncError(error);
        throw error;
      } finally {
        this.busy = false;
        this.emit();
      }
    });
    this.tail = run.catch(() => {});
    return run;
  }
  private async persist(next: ShortcutCache) {
    await this.storage.write(this.ownerId, JSON.stringify(next));
    if (!this.disposed) this.value = next;
  }

  initialize(online: boolean, places: { id: string; nickname: string }[]) {
    return this.serial(async () => {
      const raw = await this.storage.read(this.ownerId);
      const cache = raw === null ? null : parseShortcutCache(raw, this.ownerId);
      if (raw !== null && !cache) throw new Error("Invalid shortcut cache");
      this.value = cache;
      if (!online) {
        if (!cache) throw new Error("No offline shortcuts");
        return;
      }
      const remote = await this.remote.read();
      if (this.disposed) return;
      if (!cache) {
        await this.persist({
          ownerId: this.ownerId,
          baseVersion: remote?.version ?? 0,
          items: remote?.items ?? initialShortcuts(places),
          pending: false,
          conflict: null,
        });
      } else if (remote) {
        await this.persist(compareRemote(cache, remote));
      }
      await this.syncPending();
    });
  }

  edit(change: (items: HomeShortcut[]) => HomeShortcut[], online: boolean) {
    return this.serial(async () => {
      if (!this.value || this.value.conflict) throw new Error("Invalid shortcuts");
      const items = change(this.value.items);
      if (!validShortcuts(items)) throw new Error("Invalid shortcuts");
      await this.persist({ ...this.value, items, pending: true });
      if (online) {
        try {
          await this.syncPending();
        } catch (error) {
          this.error = syncError(error);
        }
      }
    });
  }

  sync() {
    return this.serial(async () => {
      if (!this.value) throw new Error("Shortcuts not loaded");
      const remote = await this.remote.read();
      if (this.disposed) return;
      if (remote) await this.persist(compareRemote(this.value, remote));
      await this.syncPending();
    });
  }

  resolve(choice: "local" | "remote", online: boolean) {
    return this.serial(async () => {
      if (!this.value?.conflict) throw new Error("No conflict");
      await this.persist(resolveShortcutConflict(this.value, choice));
      if (online) {
        try {
          await this.syncPending();
        } catch (error) {
          this.error = syncError(error);
        }
      }
    });
  }

  private async syncPending() {
    if (!this.value?.pending || this.value.conflict || this.disposed) return;
    const sent = this.value;
    const response = await this.remote.save(sent.baseVersion, sent.items);
    if (this.disposed) return;
    if (response.applied) {
      await this.persist({
        ...sent,
        baseVersion: response.version,
        items: response.items,
        pending: false,
        conflict: null,
      });
    } else {
      await this.persist(compareRemote(sent, response));
    }
  }
}
