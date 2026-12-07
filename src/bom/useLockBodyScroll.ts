import { useCallback, useEffect, useMemo, useRef } from "react";

let lockCount = 0;
let originalOverflow: string | null = null;
let originalPaddingRight: string | null = null;

function lock(): void {
  if (typeof window === "undefined") return;
  if (lockCount === 0) {
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    originalOverflow = document.body.style.overflow;
    originalPaddingRight = document.body.style.paddingRight;

    if (scrollbarWidth > 0) {
      const computedPadding = parseFloat(window.getComputedStyle(document.body).paddingRight) || 0;
      document.body.style.paddingRight = `${computedPadding + scrollbarWidth}px`;
    }
    document.body.style.overflow = "hidden";
  }
  lockCount++;
}

function unlock(): void {
  if (typeof window === "undefined") return;
  if (lockCount > 0) {
    lockCount--;
    if (lockCount === 0) {
      document.body.style.overflow = originalOverflow ?? "";
      document.body.style.paddingRight = originalPaddingRight ?? "";
      originalOverflow = null;
      originalPaddingRight = null;
    }
  }
}

export function useLockBodyScrollImperative(): { lock: () => void; unlock: () => void } {
  const localLocksRef = useRef(0);

  const safeLock = useCallback(() => {
    localLocksRef.current++;
    lock();
  }, []);

  const safeUnlock = useCallback(() => {
    if (localLocksRef.current > 0) {
      localLocksRef.current--;
      unlock();
    }
  }, []);

  useEffect(() => {
    return () => {
      while (localLocksRef.current > 0) {
        localLocksRef.current--;
        unlock();
      }
    };
  }, []);

  return useMemo(() => ({ lock: safeLock, unlock: safeUnlock }), [safeLock, safeUnlock]);
}

export function useLockBodyScroll(): (node: Element | null) => (() => void) | void {
  return useCallback((node: Element | null) => {
    if (!node) return;
    lock();
    return () => {
      unlock();
    };
  }, []);
}
