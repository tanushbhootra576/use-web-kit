import { useCallback, useState, useEffect, useRef } from "react";
import type { UseStorageOptions, UseStorageReturn, StorageType } from "../core/types";

function getStorageObject(type: StorageType): Storage | undefined {
  if (typeof window === "undefined") return undefined;
  try {
    return type === "localStorage" ? window.localStorage : window.sessionStorage;
  } catch {
    return undefined;
  }
}

const DEFAULT_SERIALIZER = {
  read: (value: string): unknown => {
    try {
      return JSON.parse(value);
    } catch {
      return value;
    }
  },
  write: (value: unknown): string => JSON.stringify(value),
};

// Same-tab listener registry so multiple hooks sharing a key stay in sync
const sameTabListeners = new Map<string, Set<() => void>>();

function notifySameTab(storageKey: string, origin?: () => void): void {
  sameTabListeners.get(storageKey)?.forEach((fn) => {
    if (fn !== origin) fn();
  });
}

export function useStorage<T>(
  key: string,
  initialValue: T,
  type: StorageType = "localStorage",
  options: UseStorageOptions = {}
): UseStorageReturn<T> {
  const serializer = options.serializer || DEFAULT_SERIALIZER;
  const registryKey = `${type}:${key}`;

  // Lazy initializer reads from storage on the client.
  // On SSR, getStorageObject returns undefined so initialValue is used.
  const [value, setValue] = useState<T>(() => {
    const storage = getStorageObject(type);
    if (!storage) return initialValue;

    try {
      const item = storage.getItem(key);
      if (item === null) return initialValue;
      return serializer.read(item) as T;
    } catch (error) {
      console.warn(`Failed to parse ${key} from ${type}:`, error);
      return initialValue;
    }
  });

  // Listen for cross-tab storage changes AND same-tab updates.
  const syncRef = useRef<(() => void) | null>(null);
  useEffect(() => {
    const storage = getStorageObject(type);
    if (!storage) return;

    const syncFromStorage = () => {
      try {
        const item = storage.getItem(key);
        if (item === null) {
          setValue(initialValue);
        } else {
          setValue(serializer.read(item) as T);
        }
      } catch (error) {
        console.warn(`Failed to parse ${key} from ${type}:`, error);
        setValue(initialValue);
      }
    };
    syncRef.current = syncFromStorage;

    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === key || e.key === null) {
        syncFromStorage();
      }
    };

    let listeners = sameTabListeners.get(registryKey);
    if (!listeners) {
      listeners = new Set();
      sameTabListeners.set(registryKey, listeners);
    }
    listeners.add(syncFromStorage);

    window.addEventListener("storage", handleStorageChange);

    return () => {
      window.removeEventListener("storage", handleStorageChange);
      listeners?.delete(syncFromStorage);
      if (listeners && listeners.size === 0) {
        sameTabListeners.delete(registryKey);
      }
    };
  }, [key, type, registryKey, initialValue, serializer]);

  const setStoredValue = useCallback((newValue: T | ((prev: T) => T)) => {
    setValue((currentValue) => {
      try {
        const storage = getStorageObject(type);
        const valueToStore = newValue instanceof Function ? newValue(currentValue) : newValue;
        if (storage) {
          storage.setItem(key, serializer.write(valueToStore));
        }
        queueMicrotask(() => notifySameTab(registryKey, syncRef.current ?? undefined));
        return valueToStore;
      } catch (error) {
        console.warn(`Failed to set ${key} in ${type}:`, error);
        return currentValue;
      }
    });
  }, [key, type, registryKey, serializer]);

  const removeStoredValue = useCallback(() => {
    try {
      const storage = getStorageObject(type);
      if (!storage) return;

      storage.removeItem(key);
      setValue(initialValue);
      notifySameTab(registryKey, syncRef.current ?? undefined);
    } catch (error) {
      console.warn(`Failed to remove ${key} from ${type}:`, error);
    }
  }, [key, type, registryKey, initialValue]);

  return {
    value,
    setValue: setStoredValue,
    removeValue: removeStoredValue,
  };
}

export default useStorage;
