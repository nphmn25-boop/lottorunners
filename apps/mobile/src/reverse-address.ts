import type { MapPoint } from "./data";
import { localEndpoint } from "./supabase";

const api = process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/+$/, "");

/**
 * Turns a location fix into a street address for the pickup field. Best effort: any problem
 * (no sign-in, no network, no address there) returns null and the caller keeps "Current location".
 */
export async function reverseAddress(
  point: MapPoint,
  accessToken?: string,
): Promise<string | null> {
  if (!accessToken || !api || !(/^https:\/\//i.test(api) || (__DEV__ && localEndpoint(api))))
    return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetch(api + "/api/maps/reverse", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + accessToken },
      body: JSON.stringify({ coord: point }),
      signal: controller.signal,
    });
    if (!response.ok) return null;
    const data = await response.json();
    return typeof data?.label === "string" && data.label.trim() ? data.label.trim() : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
