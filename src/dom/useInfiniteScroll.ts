"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { useSmartIntersection } from "./useSmartIntersection";

export interface UseInfiniteScrollOptions {
  onLoadMore: () => void | Promise<void>;
  hasMore: boolean;
  threshold?: number;
  rootMargin?: string;
  enabled?: boolean;
}

export function useInfiniteScroll(options: UseInfiniteScrollOptions): {
  sentinelRef: (el: Element | null) => (() => void) | void;
  isLoading: boolean;
  error: Error | null;
  resetError: () => void;
} {
  const {
    onLoadMore,
    hasMore,
    threshold = 0.1,
    rootMargin = "200px",
    enabled = true,
  } = options;
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const isLoadingRef = useRef(isLoading);
  isLoadingRef.current = isLoading;

  const onLoadMoreRef = useRef(onLoadMore);
  onLoadMoreRef.current = onLoadMore;

  const hasMoreRef = useRef(hasMore);
  hasMoreRef.current = hasMore;

  const enabledRef = useRef(enabled);
  enabledRef.current = enabled;

  const triggerLoad = useCallback(() => {
    if (isLoadingRef.current || !hasMoreRef.current || !enabledRef.current) return;

    isLoadingRef.current = true;
    setIsLoading(true);
    setError(null);

    Promise.resolve()
      .then(() => onLoadMoreRef.current())
      .catch((err) => {
        if (mountedRef.current) {
          setError(err instanceof Error ? err : new Error(String(err)));
        }
      })
      .finally(() => {
        isLoadingRef.current = false;
        if (mountedRef.current) {
          setIsLoading(false);
        }
      });
  }, []);

  const { ref } = useSmartIntersection({
    rootMargin,
    threshold,
    onIntersect: useCallback(
      (entry: IntersectionObserverEntry) => {
        if (entry.isIntersecting && entry.intersectionRatio >= threshold) {
          triggerLoad();
        }
      },
      [threshold, triggerLoad],
    ),
  });

  const resetError = useCallback(() => {
    setError(null);
  }, []);

  return { sentinelRef: ref, isLoading, error, resetError };
}
