import { useCallback, useEffect, useReducer, useRef } from "react";
import type { UseAIStreamReturn, AIStreamState } from "../core/types";

type Action =
  | { type: "START" }
  | { type: "CHUNK"; chunk: string }
  | { type: "DONE" }
  | { type: "ERROR"; error: Error }
  | { type: "RESET" };

function reducer(state: AIStreamState, action: Action): AIStreamState {
  switch (action.type) {
    case "START":
      return { text: "", done: false, error: null, streaming: true };
    case "CHUNK":
      return { ...state, text: state.text + action.chunk };
    case "DONE":
      return { ...state, done: true, streaming: false };
    case "ERROR":
      return { ...state, error: action.error, streaming: false };
    case "RESET":
      return { text: "", done: false, error: null, streaming: false };
    default:
      return state;
  }
}

function extractSSEPayload(data: string): string {
  try {
    const parsed = JSON.parse(data) as {
      choices?: Array<{ delta?: { content?: string }; text?: string }>;
      delta?: { text?: string };
      response?: string;
    };
    if (parsed.choices?.[0]?.delta?.content) {
      return parsed.choices[0].delta.content;
    }
    if (parsed.choices?.[0]?.text) {
      return parsed.choices[0].text;
    }
    if (parsed.delta?.text) {
      return parsed.delta.text;
    }
    if (typeof parsed.response === "string") {
      return parsed.response;
    }
    return data;
  } catch {
    return data;
  }
}

export function useAIStream(): UseAIStreamReturn & { reset: () => void } {
  const [state, dispatch] = useReducer(reducer, {
    text: "",
    done: false,
    error: null,
    streaming: false,
  });

  const abortControllerRef = useRef<AbortController | null>(null);
  const mountedRef = useRef(true);

  const abort = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
  }, []);

  const reset = useCallback(() => {
    abort();
    if (mountedRef.current) {
      dispatch({ type: "RESET" });
    }
  }, [abort]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      abort();
    };
  }, [abort]);

  const stream = useCallback(async (source: Response | ReadableStream<Uint8Array>) => {
    abort();

    const controller = new AbortController();
    abortControllerRef.current = controller;

    if (mountedRef.current) {
      dispatch({ type: "START" });
    }

    let reader: ReadableStreamDefaultReader<Uint8Array> | null = null;

    try {
      const readableStream =
        typeof Response !== "undefined" && source instanceof Response
          ? (() => {
              if (!source.body) throw new Error("Response body is empty");
              return source.body;
            })()
          : (source as ReadableStream<Uint8Array>);

      reader = readableStream.getReader();
      const decoder = new TextDecoder("utf-8");
      let lineBuffer = "";
      let isSSE = false;

      while (true) {
        if (controller.signal.aborted) {
          throw new Error("Stream cancelled");
        }

        const { value, done } = await reader.read();

        if (done) {
          // Flush any remaining buffered text
          const trailing = lineBuffer + decoder.decode();
          if (trailing) {
            let finalChunk = "";
            if (isSSE) {
              if (trailing.startsWith("data: ")) {
                const data = trailing.slice(6).trim();
                if (data && data !== "[DONE]") {
                  finalChunk = extractSSEPayload(data);
                }
              }
            } else {
              finalChunk = trailing;
            }
            if (finalChunk && mountedRef.current) {
              dispatch({ type: "CHUNK", chunk: finalChunk });
            }
          }
          break;
        }

        if (value) {
          const decoded = decoder.decode(value, { stream: true });
          if (!isSSE && (lineBuffer + decoded).includes("data: ")) {
            isSSE = true;
          }

          if (!isSSE) {
            if (decoded && mountedRef.current) {
              dispatch({ type: "CHUNK", chunk: decoded });
            }
            continue;
          }

          lineBuffer += decoded;
          const lines = lineBuffer.split("\n");
          // Keep the last potentially incomplete line in the buffer
          lineBuffer = lines.pop() ?? "";

          let textChunk = "";
          for (const rawLine of lines) {
            const line = rawLine.replace(/\r$/, "");
            if (line.startsWith("data: ")) {
              const data = line.slice(6).trim();
              if (data === "[DONE]" || data === "") continue;
              textChunk += extractSSEPayload(data);
            }
          }

          if (textChunk && mountedRef.current) {
            dispatch({ type: "CHUNK", chunk: textChunk });
          }
        }
      }

      if (mountedRef.current) {
        dispatch({ type: "DONE" });
      }
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      if (!mountedRef.current) return;
      if (error.message === "Stream cancelled" || error.name === "AbortError") {
        dispatch({ type: "DONE" });
      } else {
        dispatch({ type: "ERROR", error });
      }
    } finally {
      if (reader) {
        try {
          if (controller.signal.aborted) {
            await reader.cancel();
          }
        } catch {
          // Reader already closed
        }
        try {
          reader.releaseLock();
        } catch {
          // Lock already released
        }
      }
    }
  }, [abort]);

  return {
    ...state,
    stream,
    abort,
    reset,
  };
}
