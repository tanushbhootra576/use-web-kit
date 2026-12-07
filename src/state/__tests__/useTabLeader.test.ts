import { renderHook, act, waitFor } from "@testing-library/react";
import { useTabLeader } from "../useTabLeader";

describe("useTabLeader", () => {
  const originalLocks = (navigator as any).locks;

  afterEach(() => {
    if (originalLocks === undefined) {
      delete (navigator as any).locks;
    } else {
      Object.defineProperty(navigator, "locks", {
        value: originalLocks,
        configurable: true,
      });
    }
    jest.restoreAllMocks();
  });

  it("reports isSupported: false when navigator.locks is unavailable", () => {
    delete (navigator as any).locks;

    const { result } = renderHook(() => useTabLeader("leader-lock"));

    expect(result.current.isSupported).toBe(false);
    expect(result.current.isLeader).toBe(false);
  });

  it("acquires leadership, fires callbacks, and supports stepDown()", async () => {
    const onAcquire = jest.fn();
    const onRelease = jest.fn();

    Object.defineProperty(navigator, "locks", {
      value: {
        request: jest.fn((_name: string, _opts: any, cb: () => Promise<void>) => cb()),
      },
      configurable: true,
    });

    const { result } = renderHook(() =>
      useTabLeader("sync-worker", { onAcquire, onRelease }),
    );

    expect(result.current.isSupported).toBe(true);
    await waitFor(() => {
      expect(result.current.isLeader).toBe(true);
    });
    expect(onAcquire).toHaveBeenCalledTimes(1);

    await act(async () => {
      result.current.stepDown();
      await Promise.resolve();
    });

    await waitFor(() => {
      expect(result.current.isLeader).toBe(false);
    });
    expect(onRelease).toHaveBeenCalledTimes(1);
  });

  it("aborts pending lock request on unmount before acquisition", async () => {
    let capturedSignal: AbortSignal | undefined;
    Object.defineProperty(navigator, "locks", {
      value: {
        request: jest.fn(
          (_name: string, opts: { signal?: AbortSignal }, _cb: () => Promise<void>) => {
            capturedSignal = opts.signal;
            return new Promise((_resolve, reject) => {
              opts.signal?.addEventListener("abort", () => {
                const err = new Error("Aborted");
                err.name = "AbortError";
                reject(err);
              });
            });
          },
        ),
      },
      configurable: true,
    });

    const { result, unmount } = renderHook(() => useTabLeader("queued-lock"));
    expect(result.current.isLeader).toBe(false);
    expect(capturedSignal?.aborted).toBe(false);

    unmount();
    expect(capturedSignal?.aborted).toBe(true);
  });
});
