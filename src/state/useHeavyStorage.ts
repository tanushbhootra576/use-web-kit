import { useCallback, useSyncExternalStore } from "react";

interface OPFSWritableStream {
  write(data: Blob | string | ArrayBuffer): Promise<void>;
  close(): Promise<void>;
  abort?(): Promise<void>;
}

interface OPFSFileHandle {
  createWritable?: () => Promise<OPFSWritableStream>;
}

interface OPFSDirectoryHandle {
  keys?: () => AsyncIterable<string>;
}

export interface UseHeavyStorageReturn {
  /** Saves a Blob, string, or ArrayBuffer to the Origin Private File System (OPFS). */
  save: (key: string, data: Blob | string | ArrayBuffer) => Promise<void>;
  /** Loads the data as a File (which extends Blob). Returns null if not found. */
  load: (key: string) => Promise<File | null>;
  /** Removes the file from the OPFS. */
  remove: (key: string) => Promise<void>;
  /** Checks whether a key exists in OPFS. */
  exists: (key: string) => Promise<boolean>;
  /** Lists all stored keys in the OPFS root directory. */
  list: () => Promise<string[]>;
  /** Removes all files from the OPFS root directory. */
  clear: () => Promise<void>;
  /** Whether the current browser supports OPFS. */
  isSupported: boolean;
}

const emptySubscribe = () => () => {};
const getClientSupported = () =>
  typeof navigator !== "undefined" &&
  Boolean(navigator.storage) &&
  "getDirectory" in navigator.storage;
const getServerSupported = () => false;

function isNotFoundError(error: unknown): boolean {
  return error instanceof Error && error.name === "NotFoundError";
}

async function withOpfsLock<T>(
  key: string,
  mode: "exclusive" | "shared",
  fn: () => Promise<T>,
): Promise<T> {
  if (typeof navigator !== "undefined" && typeof navigator.locks?.request === "function") {
    return (await navigator.locks.request(`use-web-kit:opfs:${key}`, { mode }, fn)) as T;
  }
  return fn();
}

/**
 * A hook for interacting with the Origin Private File System (OPFS).
 * Perfect for storing GBs of data (images, videos, SQLite databases) asynchronously
 * without blocking the main thread (unlike localStorage or IndexedDB in some browsers).
 */
export function useHeavyStorage(): UseHeavyStorageReturn {
  const isSupported = useSyncExternalStore(
    emptySubscribe,
    getClientSupported,
    getServerSupported,
  );

  const save = useCallback(async (key: string, data: Blob | string | ArrayBuffer) => {
    if (typeof navigator === "undefined" || !navigator.storage?.getDirectory) {
      throw new Error("OPFS is not supported in this environment.");
    }
    return withOpfsLock(key, "exclusive", async () => {
      const root = await navigator.storage.getDirectory();
      const fileHandle = (await root.getFileHandle(key, { create: true })) as unknown as OPFSFileHandle;

      if (typeof fileHandle.createWritable !== "function") {
        throw new Error("createWritable is not supported on this file handle");
      }

      const writable = await fileHandle.createWritable();
      try {
        await writable.write(data);
        await writable.close();
      } catch (err) {
        await writable.abort?.().catch(() => {});
        throw err;
      }
    });
  }, []);

  const load = useCallback(async (key: string): Promise<File | null> => {
    if (typeof navigator === "undefined" || !navigator.storage?.getDirectory) {
      return null;
    }
    return withOpfsLock(key, "shared", async () => {
      try {
        const root = await navigator.storage.getDirectory();
        const fileHandle = await root.getFileHandle(key, { create: false });
        return await fileHandle.getFile();
      } catch (error) {
        if (isNotFoundError(error)) {
          return null;
        }
        throw error;
      }
    });
  }, []);

  const remove = useCallback(async (key: string): Promise<void> => {
    if (typeof navigator === "undefined" || !navigator.storage?.getDirectory) {
      return;
    }
    return withOpfsLock(key, "exclusive", async () => {
      try {
        const root = await navigator.storage.getDirectory();
        await root.removeEntry(key);
      } catch (error) {
        if (!isNotFoundError(error)) {
          throw error;
        }
      }
    });
  }, []);

  const exists = useCallback(async (key: string): Promise<boolean> => {
    if (typeof navigator === "undefined" || !navigator.storage?.getDirectory) {
      return false;
    }
    return withOpfsLock(key, "shared", async () => {
      try {
        const root = await navigator.storage.getDirectory();
        await root.getFileHandle(key, { create: false });
        return true;
      } catch (error) {
        if (isNotFoundError(error)) {
          return false;
        }
        throw error;
      }
    });
  }, []);

  const list = useCallback(async (): Promise<string[]> => {
    if (typeof navigator === "undefined" || !navigator.storage?.getDirectory) {
      return [];
    }
    const root = (await navigator.storage.getDirectory()) as unknown as OPFSDirectoryHandle;
    const keys: string[] = [];
    if (typeof root.keys === "function") {
      for await (const key of root.keys()) {
        keys.push(key);
      }
    }
    return keys;
  }, []);

  const clear = useCallback(async (): Promise<void> => {
    const keys = await list();
    await Promise.all(keys.map((k) => remove(k)));
  }, [list, remove]);

  return { save, load, remove, exists, list, clear, isSupported };
}
