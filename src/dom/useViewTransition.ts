"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { UseViewTransitionReturn } from "../core/types";

interface ViewTransitionLike {
  finished: Promise<void>;
  skipTransition?: () => void;
}

interface DocumentWithViewTransition {
  startViewTransition(updateCallback: () => void | Promise<void>): ViewTransitionLike;
}

const emptySubscribe = () => () => {};
const getClientSupported = () =>
  typeof document !== "undefined" && "startViewTransition" in document;
const getServerSupported = () => false;

/**
 * Wraps the native View Transitions API with an SSR-safe React wrapper.
 * Falls back gracefully if the API is not supported.
 */
export function useViewTransition(): UseViewTransitionReturn {
  const isSupported = useSyncExternalStore(
    emptySubscribe,
    getClientSupported,
    getServerSupported,
  );
  const [isTransitioning, setIsTransitioning] = useState(false);
  const activeTransitionRef = useRef<ViewTransitionLike | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      activeTransitionRef.current?.skipTransition?.();
      activeTransitionRef.current = null;
    };
  }, []);

  const startTransition = useCallback(
    async (updateFn: () => void | Promise<void>) => {
      if (!isSupported) {
        await updateFn();
        return;
      }

      if (mountedRef.current) {
        setIsTransitioning(true);
      }

      try {
        const doc = document as unknown as DocumentWithViewTransition;
        const transition = doc.startViewTransition(updateFn);
        activeTransitionRef.current = transition;
        await transition.finished;
      } catch (err) {
        // Ignore AbortError when a transition is skipped or superseded
        if (!(err instanceof DOMException && err.name === "AbortError")) {
          throw err;
        }
      } finally {
        activeTransitionRef.current = null;
        if (mountedRef.current) {
          setIsTransitioning(false);
        }
      }
    },
    [isSupported],
  );

  return {
    startTransition,
    isTransitioning,
    isSupported,
  };
}
