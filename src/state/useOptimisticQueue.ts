"use client";

import { useCallback, useEffect, useReducer, useRef } from "react";
import type { UseOptimisticQueueReturn } from "../core/types";

interface PendingMutation<T> {
  id: string;
  item: T;
}

interface State<T> {
  baseItems: T[];
  pending: PendingMutation<T>[];
  items: T[];
  error: Error | null;
}

type Action<T> =
  | { type: "ENQUEUE"; item: T; id: string }
  | { type: "COMMIT"; id: string; resultItems: T[] }
  | { type: "ROLLBACK"; id: string; error: Error }
  | { type: "CLEAR_ERROR" };

function computeItems<T>(baseItems: T[], pending: PendingMutation<T>[]): T[] {
  if (pending.length === 0) return baseItems;
  return [...baseItems, ...pending.map((p) => p.item)];
}

function reducer<T>(state: State<T>, action: Action<T>): State<T> {
  switch (action.type) {
    case "ENQUEUE": {
      const pending = [...state.pending, { id: action.id, item: action.item }];
      return {
        ...state,
        pending,
        items: computeItems(state.baseItems, pending),
        error: null,
      };
    }
    case "COMMIT": {
      const pending = state.pending.filter((q) => q.id !== action.id);
      return {
        ...state,
        baseItems: action.resultItems,
        pending,
        items: computeItems(action.resultItems, pending),
      };
    }
    case "ROLLBACK": {
      const pending = state.pending.filter((q) => q.id !== action.id);
      return {
        ...state,
        pending,
        items: computeItems(state.baseItems, pending),
        error: action.error,
      };
    }
    case "CLEAR_ERROR":
      return state.error ? { ...state, error: null } : state;
    default:
      return state;
  }
}

/**
 * Manages a queue of concurrent optimistic mutations with automatic per-item
 * rollback on server error without clobbering other in-flight mutations.
 */
export function useOptimisticQueue<T>(
  initialItems: T[],
): UseOptimisticQueueReturn<T> & { clearError: () => void } {
  const [state, dispatch] = useReducer(
    reducer as (state: State<T>, action: Action<T>) => State<T>,
    {
      baseItems: initialItems,
      pending: [],
      items: initialItems,
      error: null,
    },
  );

  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const enqueue = useCallback(
    (optimisticItem: T, serverCall: () => Promise<T[]>) => {
      const id =
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : Math.random().toString(36).slice(2);

      dispatch({ type: "ENQUEUE", item: optimisticItem, id });

      try {
        Promise.resolve(serverCall())
          .then((resultItems) => {
            if (mountedRef.current) {
              dispatch({ type: "COMMIT", id, resultItems });
            }
          })
          .catch((error) => {
            if (mountedRef.current) {
              dispatch({
                type: "ROLLBACK",
                id,
                error: error instanceof Error ? error : new Error(String(error)),
              });
            }
          });
      } catch (error) {
        if (mountedRef.current) {
          dispatch({
            type: "ROLLBACK",
            id,
            error: error instanceof Error ? error : new Error(String(error)),
          });
        }
      }
    },
    [],
  );

  const clearError = useCallback(() => {
    dispatch({ type: "CLEAR_ERROR" });
  }, []);

  return {
    items: state.items,
    enqueue,
    isPending: state.pending.length > 0,
    error: state.error,
    clearError,
  };
}
