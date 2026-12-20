import { afterEach, describe, expect, it, vi } from "vitest";
import {
  STARTUP_ESTIMATE_SECONDS,
  nativeSplashReady,
  startStartupWait,
  startupView,
} from "../../apps/mobile/src/startup-state";

afterEach(() => vi.useRealTimers());

describe("startup readiness", () => {
  it("keeps the native splash until the root and visible content have laid out", () => {
    expect(nativeSplashReady(false, false)).toBe(false);
    expect(nativeSplashReady(true, false)).toBe(false);
    expect(nativeSplashReady(false, true)).toBe(false);
    expect(nativeSplashReady(true, true)).toBe(true);
  });
  it("shows loading until essential account restoration finishes", () => {
    expect(startupView(false, false, false)).toBe("loading");
    expect(startupView(true, false, false)).toBe("ready");
  });
  it("offers retry for a failure or timeout, without blocking a ready account", () => {
    expect(startupView(false, true, false)).toBe("retry");
    expect(startupView(false, false, true)).toBe("retry");
    expect(startupView(true, false, true)).toBe("ready");
    expect(startupView(true, true, false)).toBe("retry");
  });
  it("offers retry after the displayed estimate and cancels the timer when startup completes", () => {
    vi.useFakeTimers();
    expect(STARTUP_ESTIMATE_SECONDS).toBe(20);
    const timedOut = vi.fn();
    let cancel = startStartupWait(timedOut);
    vi.advanceTimersByTime(STARTUP_ESTIMATE_SECONDS * 1000 - 1);
    expect(timedOut).not.toHaveBeenCalled();
    cancel();
    vi.advanceTimersByTime(1);
    expect(timedOut).not.toHaveBeenCalled();
    cancel = startStartupWait(timedOut);
    vi.advanceTimersByTime(STARTUP_ESTIMATE_SECONDS * 1000);
    expect(timedOut).toHaveBeenCalledTimes(1);
    cancel();
  });
});
