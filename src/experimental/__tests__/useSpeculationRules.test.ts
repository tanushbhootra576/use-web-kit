import { renderHook } from "@testing-library/react";
import { useSpeculationRules } from "../useSpeculationRules";

describe("useSpeculationRules", () => {
  const originalSupports = (HTMLScriptElement as any).supports;

  afterEach(() => {
    if (originalSupports === undefined) {
      delete (HTMLScriptElement as any).supports;
    } else {
      (HTMLScriptElement as any).supports = originalSupports;
    }
    document.head.querySelectorAll('script[type="speculationrules"]').forEach((el) => el.remove());
    jest.restoreAllMocks();
  });

  it("reports isSupported: false when HTMLScriptElement.supports is unavailable", () => {
    delete (HTMLScriptElement as any).supports;

    const { result } = renderHook(() =>
      useSpeculationRules({ prerender: [{ source: "list", urls: ["/next"] }] }),
    );

    expect(result.current.isSupported).toBe(false);
    expect(result.current.isActive).toBe(false);
    expect(document.head.querySelector('script[type="speculationrules"]')).toBeNull();
  });

  it("injects and cleans up <script type='speculationrules'> when supported", () => {
    (HTMLScriptElement as any).supports = jest.fn((t: string) => t === "speculationrules");

    const { result, unmount } = renderHook(() =>
      useSpeculationRules({
        prefetch: [{ source: "list", urls: ["/dashboard"], eagerness: "moderate" }],
      }),
    );

    expect(result.current.isSupported).toBe(true);
    expect(result.current.isActive).toBe(true);

    const script = document.head.querySelector('script[type="speculationrules"]');
    expect(script).not.toBeNull();
    expect(JSON.parse(script!.textContent || "{}")).toEqual({
      prefetch: [{ source: "list", urls: ["/dashboard"], eagerness: "moderate" }],
    });

    unmount();
    expect(document.head.querySelector('script[type="speculationrules"]')).toBeNull();
  });

  it("does not inject when enabled is false or rules are empty", () => {
    (HTMLScriptElement as any).supports = jest.fn(() => true);

    const { result: r1 } = renderHook(() =>
      useSpeculationRules({ prerender: [{ urls: ["/a"] }] }, { enabled: false }),
    );
    expect(r1.current.isActive).toBe(false);

    const { result: r2 } = renderHook(() => useSpeculationRules({}));
    expect(r2.current.isActive).toBe(false);
  });
});
