import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

export interface UseTabLeaderOptions {
  /** Whether this tab should participate in leader election. @default true */
  enabled?: boolean;
  /** Called when this tab acquires leadership. */
  onAcquire?: () => void;
  /** Called when this tab releases leadership (unmount, stepDown, or disabled). */
  onRelease?: () => void;
}

export interface UseTabLeaderReturn {
  /** True while this tab holds the exclusive Web Lock for `lockName`. */
  isLeader: boolean;
  /** Whether the Web Locks API (`navigator.locks`) is supported. */
  isSupported: boolean;
  /** Voluntarily release leadership so another tab can acquire it. */
  stepDown: () => void;
  /** Any unexpected error from `navigator.locks.request`. */
  error: Error | null;
}

const emptySubscribe = () => () => {};
const getServerSupported = () => false;
const getClientSupported = () =>
  typeof navigator !== "undefined" &&
  typeof navigator.locks?.request === "function";

/**
 * Coordinates cross-tab leader election using the Web Locks API (`navigator.locks`).
 * Guarantees at most one tab holds leadership for `lockName` at any time, and
 * automatically transfers leadership when the leader tab closes or unmounts.
 */
export function useTabLeader(
  lockName: string,
  options: UseTabLeaderOptions = {},
): UseTabLeaderReturn {
  const { enabled = true, onAcquire, onRelease } = options;

  const isSupported = useSyncExternalStore(
    emptySubscribe,
    getClientSupported,
    getServerSupported,
  );

  const [isLeader, setIsLeader] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const onAcquireRef = useRef(onAcquire);
  onAcquireRef.current = onAcquire;
  const onReleaseRef = useRef(onRelease);
  onReleaseRef.current = onRelease;

  const releaseLockRef = useRef<(() => void) | null>(null);

  const stepDown = useCallback(() => {
    if (releaseLockRef.current) {
      const release = releaseLockRef.current;
      releaseLockRef.current = null;
      release();
    }
  }, []);

  useEffect(() => {
    if (!enabled || !isSupported || !lockName) {
      setIsLeader(false);
      return;
    }

    let cancelled = false;
    const abortController = new AbortController();
    let acquired = false;

    const release = () => {
      if (releaseLockRef.current) {
        const fn = releaseLockRef.current;
        releaseLockRef.current = null;
        fn();
      }
    };

    navigator.locks
      .request(
        lockName,
        { mode: "exclusive", signal: abortController.signal },
        () =>
          new Promise<void>((resolve) => {
            if (cancelled) {
              resolve();
              return;
            }
            acquired = true;
            releaseLockRef.current = () => {
              resolve();
            };
            setIsLeader(true);
            setError(null);
            onAcquireRef.current?.();
          }),
      )
      .then(() => {
        if (acquired) {
          acquired = false;
          setIsLeader(false);
          onReleaseRef.current?.();
        }
      })
      .catch((err) => {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }
        if (!cancelled) {
          setError(err instanceof Error ? err : new Error(String(err)));
          setIsLeader(false);
        }
      });

    return () => {
      cancelled = true;
      if (releaseLockRef.current) {
        release();
      } else {
        abortController.abort();
      }
    };
  }, [lockName, enabled, isSupported]);

  return {
    isLeader,
    isSupported,
    stepDown,
    error,
  };
}
