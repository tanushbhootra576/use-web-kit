import { renderHook, act } from "@testing-library/react";
import { useWebMCP } from "../useWebMCP";

describe("useWebMCP", () => {
  const originalDocModelContext = (document as any).modelContext;
  const originalNavModelContext = (navigator as any).modelContext;

  afterEach(() => {
    if (originalDocModelContext === undefined) {
      delete (document as any).modelContext;
    } else {
      (document as any).modelContext = originalDocModelContext;
    }
    if (originalNavModelContext === undefined) {
      delete (navigator as any).modelContext;
    } else {
      (navigator as any).modelContext = originalNavModelContext;
    }
    jest.restoreAllMocks();
  });

  it("reports isSupported: false when modelContext is absent", () => {
    delete (document as any).modelContext;
    delete (navigator as any).modelContext;

    const { result } = renderHook(() =>
      useWebMCP({
        name: "search",
        description: "Search items",
        execute: async () => [],
      }),
    );

    expect(result.current.isSupported).toBe(false);
    expect(result.current.isRegistered).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it("registers and unregisters tools via document.modelContext.registerTool", () => {
    const registerTool = jest.fn();
    const unregisterTool = jest.fn();
    (document as any).modelContext = { registerTool, unregisterTool };

    const execute = jest.fn(async (args: { q: string }) => ({ hits: [args.q] }));

    const { result, unmount } = renderHook(() =>
      useWebMCP({
        name: "search_docs",
        description: "Search documentation",
        inputSchema: { type: "object", properties: { q: { type: "string" } } },
        execute,
      }),
    );

    expect(result.current.isSupported).toBe(true);
    expect(result.current.isRegistered).toBe(true);
    expect(registerTool).toHaveBeenCalledTimes(1);
    expect(registerTool.mock.calls[0][0].name).toBe("search_docs");

    // Invoking the registered execute wrapper forwards to the latest execute fn
    registerTool.mock.calls[0][0].execute({ q: "hooks" });
    expect(execute).toHaveBeenCalledWith({ q: "hooks" }, undefined);

    unmount();
    expect(unregisterTool).toHaveBeenCalledWith("search_docs");
  });

  it("uses latest execute callback without re-registering on re-render", () => {
    const registerTool = jest.fn();
    const unregisterTool = jest.fn();
    (document as any).modelContext = { registerTool, unregisterTool };

    let fn = jest.fn(() => "v1");
    const { rerender } = renderHook(
      ({ exec }) =>
        useWebMCP({
          name: "ping",
          description: "Ping tool",
          execute: exec,
        }),
      { initialProps: { exec: fn } },
    );

    expect(registerTool).toHaveBeenCalledTimes(1);

    const fn2 = jest.fn(() => "v2");
    rerender({ exec: fn2 });

    // Should NOT re-register when only execute reference changed
    expect(registerTool).toHaveBeenCalledTimes(1);
    const res = registerTool.mock.calls[0][0].execute({});
    expect(res).toBe("v2");
    expect(fn2).toHaveBeenCalledTimes(1);
  });

  it("falls back to provideContext / clearContext when registerTool is absent", () => {
    const provideContext = jest.fn();
    const clearContext = jest.fn();
    (document as any).modelContext = { provideContext, clearContext };

    const { result, unmount } = renderHook(() =>
      useWebMCP([
        { name: "a", description: "Tool A", execute: () => 1 },
        { name: "b", description: "Tool B", execute: () => 2 },
      ]),
    );

    expect(result.current.isRegistered).toBe(true);
    expect(provideContext).toHaveBeenCalledTimes(1);
    expect(provideContext.mock.calls[0][0].tools).toHaveLength(2);

    unmount();
    expect(clearContext).toHaveBeenCalledTimes(1);
  });

  it("respects enabled: false and supports manual register/unregister", () => {
    const registerTool = jest.fn();
    const unregisterTool = jest.fn();
    (document as any).modelContext = { registerTool, unregisterTool };

    const { result } = renderHook(() =>
      useWebMCP(
        { name: "manual", description: "Manual tool", execute: () => true },
        { enabled: false },
      ),
    );

    expect(result.current.isRegistered).toBe(false);
    expect(registerTool).not.toHaveBeenCalled();

    act(() => {
      result.current.register();
    });
    expect(result.current.isRegistered).toBe(true);
    expect(registerTool).toHaveBeenCalledTimes(1);

    act(() => {
      result.current.unregister();
    });
    expect(result.current.isRegistered).toBe(false);
    expect(unregisterTool).toHaveBeenCalledWith("manual");
  });

  it("captures registration errors", () => {
    (document as any).modelContext = {
      registerTool: () => {
        throw new Error("Duplicate tool");
      },
    };

    const { result } = renderHook(() =>
      useWebMCP({ name: "dup", description: "Dup", execute: () => null }),
    );

    expect(result.current.isRegistered).toBe(false);
    expect(result.current.error?.message).toBe("Duplicate tool");
  });
});
