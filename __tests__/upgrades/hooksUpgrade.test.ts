import { renderHook, act } from "@testing-library/react";
import {
  useClipboard,
  useLockBodyScroll,
  useLockBodyScrollImperative,
  useAIStream,
  useOptimisticQueue,
  useViewTransition,
  useScrollProgress,
} from "../../src/index";

describe("Upgraded hooks deep behavior", () => {
  describe("useClipboard", () => {
    it("copies text via navigator.clipboard, reads it, and resets", async () => {
      const writeText = jest.fn().mockResolvedValue(undefined);
      const readText = jest.fn().mockResolvedValue("hello");
      Object.defineProperty(navigator, "clipboard", {
        value: { writeText, readText },
        configurable: true,
      });

      const { result } = renderHook(() => useClipboard(0));

      let ok = false;
      await act(async () => {
        ok = await result.current.copy("world");
      });
      expect(ok).toBe(true);
      expect(result.current.copied).toBe(true);
      expect(writeText).toHaveBeenCalledWith("world");

      let text: string | null = null;
      await act(async () => {
        text = await result.current.read();
      });
      expect(text).toBe("hello");

      act(() => result.current.reset());
      expect(result.current.copied).toBe(false);
    });
  });

  describe("useLockBodyScroll", () => {
    it("locks and unlocks via ref callback and auto-unlocks imperative on unmount", () => {
      document.body.style.overflow = "auto";
      const { result } = renderHook(() => useLockBodyScroll());
      const el = document.createElement("div");

      let cleanup: (() => void) | void;
      act(() => {
        cleanup = result.current(el);
      });
      expect(document.body.style.overflow).toBe("hidden");

      const imp = renderHook(() => useLockBodyScrollImperative());
      act(() => {
        imp.result.current.lock();
      });

      // First cleanup shouldn't unlock while imperative lock is active
      act(() => {
        if (typeof cleanup === "function") cleanup();
      });
      expect(document.body.style.overflow).toBe("hidden");

      // Unmounting imperative hook auto-unlocks
      imp.unmount();
      expect(document.body.style.overflow).toBe("auto");
    });
  });

  describe("useAIStream", () => {
    it("parses split SSE chunks across network reads", async () => {
      const { TextEncoder: NodeTextEncoder, TextDecoder: NodeTextDecoder } = require("util");
      if (typeof globalThis.TextDecoder === "undefined") {
        (globalThis as unknown as { TextDecoder: unknown }).TextDecoder = NodeTextDecoder;
      }
      const encoder = new NodeTextEncoder();
      const chunks = [
        'data: {"choices":[{"delta":{"con',
        'tent":"Hello "}}]}\n\ndata: {"delta":{"text":"World"}}\n\ndata: [DONE]\n',
      ];
      let idx = 0;
      const stream = {
        getReader() {
          return {
            read: async () => {
              if (idx < chunks.length) {
                return { value: new Uint8Array(encoder.encode(chunks[idx++])), done: false };
              }
              return { value: undefined, done: true };
            },
            cancel: async () => {},
            releaseLock: () => {},
          };
        },
      } as unknown as ReadableStream<Uint8Array>;

      const { result } = renderHook(() => useAIStream());

      await act(async () => {
        await result.current.stream(stream);
      });

      expect(result.current.text).toBe("Hello World");
      expect(result.current.done).toBe(true);
      expect(result.current.streaming).toBe(false);

      act(() => result.current.reset());
      expect(result.current.text).toBe("");
      expect(result.current.done).toBe(false);
    });
  });

  describe("useOptimisticQueue", () => {
    it("handles concurrent mutations without clobbering sibling in-flight items", async () => {
      let resolveA!: (v: string[]) => void;
      let rejectB!: (e: Error) => void;

      const callA = () =>
        new Promise<string[]>((res) => {
          resolveA = res;
        });
      const callB = () =>
        new Promise<string[]>((_, rej) => {
          rejectB = rej;
        });

      const { result } = renderHook(() => useOptimisticQueue<string>(["init"]));

      act(() => {
        result.current.enqueue("A", callA);
        result.current.enqueue("B", callB);
      });

      expect(result.current.items).toEqual(["init", "A", "B"]);
      expect(result.current.isPending).toBe(true);

      // B fails while A is still pending: A must remain in items!
      await act(async () => {
        rejectB(new Error("B failed"));
        await Promise.resolve();
      });

      expect(result.current.items).toEqual(["init", "A"]);
      expect(result.current.error?.message).toBe("B failed");
      expect(result.current.isPending).toBe(true);

      // A commits
      await act(async () => {
        resolveA(["init", "A-confirmed"]);
        await Promise.resolve();
      });

      expect(result.current.items).toEqual(["init", "A-confirmed"]);
      expect(result.current.isPending).toBe(false);

      act(() => result.current.clearError());
      expect(result.current.error).toBeNull();
    });
  });

  describe("useViewTransition & useScrollProgress", () => {
    it("runs fallback updateFn in useViewTransition when unsupported", async () => {
      const { result } = renderHook(() => useViewTransition());
      const fn = jest.fn();
      await act(async () => {
        await result.current.startTransition(fn);
      });
      expect(fn).toHaveBeenCalledTimes(1);
    });

    it("computes scroll progress and cleans up on unmount", () => {
      const { result } = renderHook(() => useScrollProgress());
      const el = document.createElement("div");
      Object.defineProperty(el, "scrollHeight", { value: 200, configurable: true });
      Object.defineProperty(el, "clientHeight", { value: 100, configurable: true });
      Object.defineProperty(el, "scrollTop", { value: 50, configurable: true });

      let cleanup: (() => void) | void;
      act(() => {
        cleanup = result.current.ref(el);
      });

      expect(result.current.progress).toBe(0.5);
      expect(result.current.scrollY).toBe(50);

      act(() => {
        if (typeof cleanup === "function") cleanup();
      });
    });
  });
});
