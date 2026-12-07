import { renderHook, act } from "@testing-library/react";
import { useLongAnimationFrames } from "../useLongAnimationFrames";

describe("useLongAnimationFrames", () => {
  const originalPerfObserver = global.PerformanceObserver;

  afterEach(() => {
    global.PerformanceObserver = originalPerfObserver;
    jest.restoreAllMocks();
  });

  it("reports isSupported: false when long-animation-frame is not in supportedEntryTypes", () => {
    (global as any).PerformanceObserver = class {
      static supportedEntryTypes = ["measure", "navigation"];
      observe() {}
      disconnect() {}
    };

    const { result } = renderHook(() => useLongAnimationFrames());

    expect(result.current.isSupported).toBe(false);
    expect(result.current.entries).toEqual([]);
    expect(result.current.count).toBe(0);
  });

  it("observes LoAF entries, computes stats, respects maxEntries, and clears", () => {
    let observerCallback: ((list: { getEntries: () => any[] }) => void) | null = null;
    const disconnectSpy = jest.fn();

    (global as any).PerformanceObserver = class {
      static supportedEntryTypes = ["long-animation-frame"];
      constructor(cb: (list: { getEntries: () => any[] }) => void) {
        observerCallback = cb;
      }
      observe() {}
      disconnect = disconnectSpy;
    };

    const onLongFrame = jest.fn();

    const { result, unmount } = renderHook(() =>
      useLongAnimationFrames({ maxEntries: 2, minDuration: 60, onLongFrame }),
    );

    expect(result.current.isSupported).toBe(true);

    act(() => {
      observerCallback?.({
        getEntries: () => [
          { name: "self", entryType: "long-animation-frame", startTime: 10, duration: 55, blockingDuration: 5 },
          { name: "self", entryType: "long-animation-frame", startTime: 100, duration: 120, blockingDuration: 70 },
          { name: "self", entryType: "long-animation-frame", startTime: 300, duration: 200 },
          { name: "self", entryType: "long-animation-frame", startTime: 600, duration: 90, blockingDuration: 40 },
        ],
      });
    });

    // 55ms entry was filtered out by minDuration: 60
    expect(onLongFrame).toHaveBeenCalledTimes(3);
    expect(result.current.count).toBe(3);
    expect(result.current.entries).toHaveLength(2); // capped at maxEntries: 2
    expect(result.current.latestEntry?.duration).toBe(90);
    expect(result.current.maxDuration).toBe(200);
    // 70 + (200 - 50) + 40 = 260
    expect(result.current.totalBlockingDuration).toBe(260);

    act(() => {
      result.current.clear();
    });

    expect(result.current.count).toBe(0);
    expect(result.current.entries).toEqual([]);
    expect(result.current.latestEntry).toBeNull();
    expect(result.current.maxDuration).toBe(0);
    expect(result.current.totalBlockingDuration).toBe(0);

    unmount();
    expect(disconnectSpy).toHaveBeenCalledTimes(1);
  });
});
