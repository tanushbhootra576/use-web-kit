import { useCallback, useSyncExternalStore } from "react";
import type { PageLifecycle } from "../core/types";

// ── Module-level singleton ──────────────────────────────────────────────────

function readState(): PageLifecycle {
  if (typeof document === "undefined") {
    return { visible: true, focused: true, frozen: false };
  }
  return {
    visible: document.visibilityState === "visible",
    focused: document.hasFocus(),
    frozen: false,
  };
}

let currentSnapshot: PageLifecycle = readState();

const SERVER_SNAPSHOT: PageLifecycle = {
  visible: true,
  focused: true,
  frozen: false,
};

const listeners = new Set<() => void>();

function notify(): void {
  listeners.forEach((fn) => fn());
}

function update(): void {
  currentSnapshot = readState();
  notify();
}

function onFocus(): void {
  currentSnapshot = { ...currentSnapshot, focused: true };
  notify();
}

function onBlur(): void {
  currentSnapshot = { ...currentSnapshot, focused: false };
  notify();
}

function onFreeze(): void {
  currentSnapshot = { ...currentSnapshot, frozen: true };
  notify();
}

function onPageHide(): void {
  currentSnapshot = { visible: false, focused: currentSnapshot.focused, frozen: true };
  notify();
}

let initialized = false;

function teardownListeners(): void {
  if (!initialized || typeof window === "undefined") return;
  initialized = false;

  document.removeEventListener("visibilitychange", update);
  window.removeEventListener("focus", onFocus);
  window.removeEventListener("blur", onBlur);
  window.removeEventListener("pagehide", onPageHide);

  try {
    document.removeEventListener("freeze", onFreeze);
  } catch {
    // freeze event not supported in all browsers
  }
}

function ensureListeners(): void {
  if (initialized || typeof window === "undefined") return;
  initialized = true;
  currentSnapshot = readState();

  document.addEventListener("visibilitychange", update);
  window.addEventListener("focus", onFocus);
  window.addEventListener("blur", onBlur);
  window.addEventListener("pagehide", onPageHide);

  try {
    document.addEventListener("freeze", onFreeze);
  } catch {
    // freeze event not supported in all browsers
  }
}

// ── The Hook ────────────────────────────────────────────────────────────────

/**
 * Tracks page visibility, focus, and frozen states.
 *
 * Uses `useSyncExternalStore` with a module-level singleton to guarantee
 * hydration safety and eliminate per-component listener overhead. One set of
 * listeners serves all subscribers.
 */
export function usePageLifecycle(): PageLifecycle {
  const subscribe = useCallback((onStoreChange: () => void): (() => void) => {
    ensureListeners();
    listeners.add(onStoreChange);
    return () => {
      listeners.delete(onStoreChange);
      if (listeners.size === 0) {
        teardownListeners();
      }
    };
  }, []);

  const getSnapshot = useCallback((): PageLifecycle => currentSnapshot, []);
  const getServerSnapshot = useCallback((): PageLifecycle => SERVER_SNAPSHOT, []);

  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export default usePageLifecycle;
