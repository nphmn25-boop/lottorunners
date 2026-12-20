export type StartupView = "loading" | "retry" | "ready";
export const STARTUP_ESTIMATE_SECONDS = 20;

export function nativeSplashReady(rootLaidOut: boolean, contentLaidOut: boolean): boolean {
  return rootLaidOut && contentLaidOut;
}

export function startStartupWait(onTimeout: () => void): () => void {
  const timer = setTimeout(onTimeout, STARTUP_ESTIMATE_SECONDS * 1000);
  return () => clearTimeout(timer);
}

/** The timeout is a failure boundary, not a minimum loading duration. */
export function startupView(ready: boolean, failure: boolean, timedOut: boolean): StartupView {
  if (failure) return "retry";
  if (ready) return "ready";
  return timedOut ? "retry" : "loading";
}
