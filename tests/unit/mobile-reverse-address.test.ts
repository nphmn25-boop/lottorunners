import { afterEach, beforeEach, expect, it, vi } from "vitest";

vi.mock("../../apps/mobile/src/supabase", () => ({ localEndpoint: () => false }));

const point = { lat: -17.93, lng: 19.77 };
const upstream = vi.fn();

beforeEach(() => {
  vi.stubGlobal("__DEV__", false);
  vi.stubGlobal("fetch", upstream);
  vi.stubEnv("EXPO_PUBLIC_API_URL", "https://api.example.test/");
  vi.resetModules();
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.resetAllMocks();
});

async function run(token?: string) {
  const { reverseAddress } = await import("../../apps/mobile/src/reverse-address");
  return reverseAddress(point, token);
}

it("returns the street address and sends the user's token", async () => {
  upstream.mockResolvedValueOnce(
    Response.json({ label: " Sam Nujoma Dr, Rundu, Namibia ", coord: point }),
  );
  expect(await run("t0ken")).toBe("Sam Nujoma Dr, Rundu, Namibia");
  const [url, init] = upstream.mock.calls[0];
  expect(url).toBe("https://api.example.test/api/maps/reverse");
  expect(init.headers.Authorization).toBe("Bearer t0ken");
  expect(JSON.parse(init.body)).toEqual({ coord: point });
});

it("falls back to null without a session, on errors and on empty answers", async () => {
  expect(await run(undefined)).toBeNull();
  expect(upstream).not.toHaveBeenCalled();
  upstream.mockResolvedValueOnce(new Response("no", { status: 503 }));
  expect(await run("t")).toBeNull();
  upstream.mockRejectedValueOnce(new Error("offline"));
  expect(await run("t")).toBeNull();
  upstream.mockResolvedValueOnce(Response.json(null));
  expect(await run("t")).toBeNull();
});

it("refuses a plain-http API outside development", async () => {
  vi.stubEnv("EXPO_PUBLIC_API_URL", "http://insecure.example.test");
  expect(await run("t")).toBeNull();
  expect(upstream).not.toHaveBeenCalled();
});
