import { useCallback, useReducer, useEffect, useRef } from "react";

interface ClipboardState {
  copied: boolean;
  error: Error | null;
}

type ClipboardAction =
  | { type: "COPY_START" }
  | { type: "COPY_SUCCESS" }
  | { type: "COPY_ERROR"; error: Error }
  | { type: "RESET" };

function clipboardReducer(state: ClipboardState, action: ClipboardAction): ClipboardState {
  switch (action.type) {
    case "COPY_START":
      return { copied: false, error: null };
    case "COPY_SUCCESS":
      return { copied: true, error: null };
    case "COPY_ERROR":
      return { copied: false, error: action.error };
    case "RESET":
      return { copied: false, error: null };
    default:
      return state;
  }
}

function legacyCopy(text: string): boolean {
  if (typeof document === "undefined") return false;
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  textarea.style.pointerEvents = "none";
  document.body.appendChild(textarea);
  textarea.select();
  let success = false;
  try {
    success = document.execCommand("copy");
  } finally {
    document.body.removeChild(textarea);
  }
  return success;
}

export function useClipboard(resetDelay = 2000): {
  copy: (text: string) => Promise<boolean>;
  read: () => Promise<string | null>;
  reset: () => void;
  copied: boolean;
  error: Error | null;
} {
  const [state, dispatch] = useReducer(clipboardReducer, {
    copied: false,
    error: null,
  });

  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const copy = useCallback(async (text: string): Promise<boolean> => {
    if (typeof window === "undefined") {
      if (mountedRef.current) {
        dispatch({ type: "COPY_ERROR", error: new Error("Clipboard API not available") });
      }
      return false;
    }

    if (mountedRef.current) {
      dispatch({ type: "COPY_START" });
    }

    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        await navigator.clipboard.writeText(text);
      } else if (!legacyCopy(text)) {
        throw new Error("Clipboard API not available");
      }

      if (mountedRef.current) {
        dispatch({ type: "COPY_SUCCESS" });
      }
      return true;
    } catch (err) {
      // Fallback to execCommand if async Clipboard API was blocked (e.g. iframe / permissions)
      if (legacyCopy(text)) {
        if (mountedRef.current) {
          dispatch({ type: "COPY_SUCCESS" });
        }
        return true;
      }
      const error = err instanceof Error ? err : new Error(String(err));
      if (mountedRef.current) {
        dispatch({ type: "COPY_ERROR", error });
      }
      return false;
    }
  }, []);

  const read = useCallback(async (): Promise<string | null> => {
    if (
      typeof window === "undefined" ||
      !navigator.clipboard ||
      typeof navigator.clipboard.readText !== "function"
    ) {
      if (mountedRef.current) {
        dispatch({ type: "COPY_ERROR", error: new Error("Clipboard read API not available") });
      }
      return null;
    }

    try {
      return await navigator.clipboard.readText();
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      if (mountedRef.current) {
        dispatch({ type: "COPY_ERROR", error });
      }
      return null;
    }
  }, []);

  const reset = useCallback(() => {
    dispatch({ type: "RESET" });
  }, []);

  useEffect(() => {
    if (!state.copied || resetDelay <= 0) return;

    const timeoutId = setTimeout(() => {
      dispatch({ type: "RESET" });
    }, resetDelay);

    return () => {
      clearTimeout(timeoutId);
    };
  }, [state.copied, resetDelay]);

  return { copy, read, reset, copied: state.copied, error: state.error };
}
