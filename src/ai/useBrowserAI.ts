import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

export type BrowserAIAvailability =
  | "available"
  | "downloadable"
  | "downloading"
  | "unavailable"
  | "unsupported"
  | "checking";

export type BrowserAIStatus = "idle" | "loading" | "streaming" | "error";

export interface BrowserAIMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface UseBrowserAIOptions {
  /** System prompt used when creating the LanguageModel session. */
  systemPrompt?: string;
  /** Initial conversation messages for session context. */
  initialPrompts?: BrowserAIMessage[];
  /** Sampling temperature. */
  temperature?: number;
  /** Top-K sampling parameter. */
  topK?: number;
  /** Whether to check `LanguageModel.availability()` on mount. @default true */
  autoCheckAvailability?: boolean;
}

export interface BrowserAIPromptOptions {
  signal?: AbortSignal;
}

export interface UseBrowserAIReturn {
  /** Whether `window.LanguageModel` is available in this browser. */
  isSupported: boolean;
  /** Model availability reported by `LanguageModel.availability()`. */
  availability: BrowserAIAvailability;
  /** Current execution status. */
  status: BrowserAIStatus;
  /** Latest generated response text (incrementally updated during streaming). */
  response: string;
  /** Error from the most recent operation, if any. */
  error: Error | null;
  /** Model download progress (0 to 1) when downloading an on-device model. */
  downloadProgress: number | null;
  /** Run a non-streaming prompt and return the complete response. */
  prompt: (input: string, options?: BrowserAIPromptOptions) => Promise<string>;
  /** Run a streaming prompt, updating `response` as chunks arrive, and return the full text. */
  promptStreaming: (input: string, options?: BrowserAIPromptOptions) => Promise<string>;
  /** Abort any in-flight prompt request. */
  abort: () => void;
  /** Destroy the underlying `LanguageModel` session to free memory. */
  destroy: () => void;
  /** Reset response and error state (aborts any in-flight request). */
  reset: () => void;
}

interface LanguageModelSessionLike {
  prompt: (input: string, options?: { signal?: AbortSignal }) => Promise<string>;
  promptStreaming: (input: string, options?: { signal?: AbortSignal }) => AsyncIterable<string>;
  destroy?: () => void;
}

interface LanguageModelMonitorLike {
  addEventListener: (
    event: string,
    listener: (e: { loaded?: number; total?: number }) => void,
  ) => void;
}

interface LanguageModelFactoryLike {
  availability?: (options?: Record<string, unknown>) => Promise<BrowserAIAvailability>;
  create: (
    options?: Record<string, unknown> & { monitor?: (m: LanguageModelMonitorLike) => void },
  ) => Promise<LanguageModelSessionLike>;
}

const emptySubscribe = () => () => {};
const getServerSupported = () => false;

function getLanguageModel(): LanguageModelFactoryLike | null {
  if (typeof window === "undefined") return null;
  const lm = (window as unknown as { LanguageModel?: LanguageModelFactoryLike }).LanguageModel;
  return lm && typeof lm.create === "function" ? lm : null;
}

const getClientSupported = () => getLanguageModel() !== null;

/**
 * React 19 hook for the browser's built-in Prompt API (`window.LanguageModel`).
 * Supports availability checks, on-device model download progress, lazy session
 * management, streaming responses, and AbortController cancellation.
 */
export function useBrowserAI(options: UseBrowserAIOptions = {}): UseBrowserAIReturn {
  const {
    systemPrompt,
    initialPrompts,
    temperature,
    topK,
    autoCheckAvailability = true,
  } = options;

  const isSupported = useSyncExternalStore(
    emptySubscribe,
    getClientSupported,
    getServerSupported,
  );

  const [availability, setAvailability] = useState<BrowserAIAvailability>(() =>
    getClientSupported() ? (autoCheckAvailability ? "checking" : "available") : "unsupported",
  );
  const [status, setStatus] = useState<BrowserAIStatus>("idle");
  const [response, setResponse] = useState("");
  const [error, setError] = useState<Error | null>(null);
  const [downloadProgress, setDownloadProgress] = useState<number | null>(null);

  const sessionRef = useRef<LanguageModelSessionLike | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      abortControllerRef.current?.abort();
      sessionRef.current?.destroy?.();
      sessionRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!isSupported) {
      setAvailability("unsupported");
      return;
    }
    if (!autoCheckAvailability) return;

    const lm = getLanguageModel();
    if (!lm || typeof lm.availability !== "function") {
      setAvailability("available");
      return;
    }

    let cancelled = false;
    setAvailability("checking");

    lm.availability()
      .then((result) => {
        if (!cancelled && mountedRef.current) {
          setAvailability(result);
        }
      })
      .catch(() => {
        if (!cancelled && mountedRef.current) {
          setAvailability("unavailable");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [isSupported, autoCheckAvailability]);

  const getOrCreateSession = useCallback(async (): Promise<LanguageModelSessionLike> => {
    if (sessionRef.current) {
      return sessionRef.current;
    }

    const lm = getLanguageModel();
    if (!lm) {
      throw new Error("window.LanguageModel is not supported in this environment.");
    }

    const createOpts: Record<string, unknown> & {
      monitor?: (m: LanguageModelMonitorLike) => void;
    } = {
      monitor(m: LanguageModelMonitorLike) {
        m.addEventListener("downloadprogress", (e) => {
          if (!mountedRef.current) return;
          if (typeof e.loaded === "number") {
            const total = typeof e.total === "number" && e.total > 0 ? e.total : 1;
            setDownloadProgress(Math.min(1, Math.max(0, e.loaded / total)));
          }
        });
      },
    };

    if (initialPrompts && initialPrompts.length > 0) {
      createOpts.initialPrompts = initialPrompts;
    } else if (systemPrompt) {
      createOpts.initialPrompts = [{ role: "system", content: systemPrompt }];
    }
    if (temperature !== undefined) createOpts.temperature = temperature;
    if (topK !== undefined) createOpts.topK = topK;

    const session = await lm.create(createOpts);
    sessionRef.current = session;
    return session;
  }, [systemPrompt, initialPrompts, temperature, topK]);

  const abort = useCallback(() => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    if (mountedRef.current) {
      setStatus((prev) => (prev === "loading" || prev === "streaming" ? "idle" : prev));
    }
  }, []);

  const destroy = useCallback(() => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    sessionRef.current?.destroy?.();
    sessionRef.current = null;
    if (mountedRef.current) {
      setStatus("idle");
    }
  }, []);

  const reset = useCallback(() => {
    abort();
    if (mountedRef.current) {
      setResponse("");
      setError(null);
      setStatus("idle");
    }
  }, [abort]);

  const createMergedSignal = (externalSignal?: AbortSignal): AbortController => {
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    if (externalSignal) {
      if (externalSignal.aborted) {
        controller.abort(externalSignal.reason);
      } else {
        externalSignal.addEventListener("abort", () => controller.abort(externalSignal.reason), {
          once: true,
        });
      }
    }
    return controller;
  };

  const prompt = useCallback(
    async (input: string, promptOpts?: BrowserAIPromptOptions): Promise<string> => {
      const controller = createMergedSignal(promptOpts?.signal);
      setStatus("loading");
      setError(null);

      try {
        const session = await getOrCreateSession();
        const result = await session.prompt(input, { signal: controller.signal });
        if (mountedRef.current && !controller.signal.aborted) {
          setResponse(result);
          setStatus("idle");
        }
        return result;
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          if (mountedRef.current) setStatus("idle");
          throw err;
        }
        const normalized = err instanceof Error ? err : new Error(String(err));
        if (mountedRef.current) {
          setError(normalized);
          setStatus("error");
        }
        throw normalized;
      }
    },
    [getOrCreateSession],
  );

  const promptStreaming = useCallback(
    async (input: string, promptOpts?: BrowserAIPromptOptions): Promise<string> => {
      const controller = createMergedSignal(promptOpts?.signal);
      setStatus("streaming");
      setError(null);
      setResponse("");

      try {
        const session = await getOrCreateSession();
        const stream = session.promptStreaming(input, { signal: controller.signal });
        let accumulated = "";

        for await (const chunk of stream) {
          if (controller.signal.aborted) break;
          accumulated += chunk;
          if (mountedRef.current) {
            setResponse(accumulated);
          }
        }

        if (mountedRef.current && !controller.signal.aborted) {
          setStatus("idle");
        }
        return accumulated;
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          if (mountedRef.current) setStatus("idle");
          throw err;
        }
        const normalized = err instanceof Error ? err : new Error(String(err));
        if (mountedRef.current) {
          setError(normalized);
          setStatus("error");
        }
        throw normalized;
      }
    },
    [getOrCreateSession],
  );

  return {
    isSupported,
    availability,
    status,
    response,
    error,
    downloadProgress,
    prompt,
    promptStreaming,
    abort,
    destroy,
    reset,
  };
}
