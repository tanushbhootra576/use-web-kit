import { renderHook, act, waitFor } from "@testing-library/react";
import { useBrowserAI } from "../useBrowserAI";

describe("useBrowserAI", () => {
  const originalLanguageModel = (window as any).LanguageModel;

  afterEach(() => {
    if (originalLanguageModel === undefined) {
      delete (window as any).LanguageModel;
    } else {
      (window as any).LanguageModel = originalLanguageModel;
    }
    jest.restoreAllMocks();
  });

  it("reports unsupported when window.LanguageModel is absent", () => {
    delete (window as any).LanguageModel;

    const { result } = renderHook(() => useBrowserAI());

    expect(result.current.isSupported).toBe(false);
    expect(result.current.availability).toBe("unsupported");
    expect(result.current.status).toBe("idle");
  });

  it("checks availability and runs prompt + promptStreaming", async () => {
    const mockDestroy = jest.fn();
    const mockSession = {
      prompt: jest.fn(async (input: string) => `Echo: ${input}`),
      promptStreaming: jest.fn(async function* () {
        yield "Hello ";
        yield "world!";
      }),
      destroy: mockDestroy,
    };

    (window as any).LanguageModel = {
      availability: jest.fn(async () => "available"),
      create: jest.fn(async () => mockSession),
    };

    const { result, unmount } = renderHook(() =>
      useBrowserAI({ systemPrompt: "Be concise." }),
    );

    await waitFor(() => {
      expect(result.current.availability).toBe("available");
    });

    let answer = "";
    await act(async () => {
      answer = await result.current.prompt("Hi");
    });

    expect(answer).toBe("Echo: Hi");
    expect(result.current.response).toBe("Echo: Hi");
    expect(result.current.status).toBe("idle");

    let streamed = "";
    await act(async () => {
      streamed = await result.current.promptStreaming("Stream");
    });

    expect(streamed).toBe("Hello world!");
    expect(result.current.response).toBe("Hello world!");
    expect(result.current.status).toBe("idle");

    unmount();
    expect(mockDestroy).toHaveBeenCalledTimes(1);
  });

  it("tracks downloadProgress via monitor callback", async () => {
    const mockSession = {
      prompt: jest.fn(async () => "ok"),
      promptStreaming: jest.fn(),
      destroy: jest.fn(),
    };

    (window as any).LanguageModel = {
      availability: jest.fn(async () => "downloadable"),
      create: jest.fn(async (opts: any) => {
        const listeners: Record<string, (e: any) => void> = {};
        opts.monitor({
          addEventListener: (ev: string, cb: (e: any) => void) => {
            listeners[ev] = cb;
          },
        });
        listeners.downloadprogress?.({ loaded: 50, total: 100 });
        return mockSession;
      }),
    };

    const { result } = renderHook(() => useBrowserAI({ autoCheckAvailability: false }));

    await act(async () => {
      await result.current.prompt("test");
    });

    expect(result.current.downloadProgress).toBe(0.5);
  });

  it("handles prompt errors and reset()", async () => {
    (window as any).LanguageModel = {
      availability: jest.fn(async () => "available"),
      create: jest.fn(async () => ({
        prompt: jest.fn(async () => {
          throw new Error("Model quota exceeded");
        }),
        promptStreaming: jest.fn(),
      })),
    };

    const { result } = renderHook(() => useBrowserAI({ autoCheckAvailability: false }));

    await act(async () => {
      await expect(result.current.prompt("fail")).rejects.toThrow("Model quota exceeded");
    });

    expect(result.current.status).toBe("error");
    expect(result.current.error?.message).toBe("Model quota exceeded");

    act(() => {
      result.current.reset();
    });

    expect(result.current.status).toBe("idle");
    expect(result.current.error).toBeNull();
    expect(result.current.response).toBe("");
  });
});
