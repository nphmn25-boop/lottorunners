import { describe, expect, it } from "vitest";
import { fromPayload } from "../../apps/mobile/src/jobs";

const row = (extra: Record<string, unknown>) =>
  ({
    id: "job-1",
    updated_at: "2026-12-20T12:00:00Z",
    payload: { status: "completed", serviceType: "delivery", ...extra },
  }) as never;

describe("booking creation date", () => {
  it("uses the first status history entry when a business batch has no createdAt", () => {
    const job = fromPayload(
      row({ statusHistory: [{ status: "pending", at: "2026-12-20T10:15:00.123456+00:00" }] }),
    );
    expect(job?.createdAt).toBe(Date.parse("2026-12-20T10:15:00.123Z"));
  });

  it("keeps an explicit createdAt", () => {
    const job = fromPayload(
      row({ createdAt: 1000, statusHistory: [{ at: "2026-12-20T10:15:00Z" }] }),
    );
    expect(job?.createdAt).toBe(1000);
  });

  it("stays undefined when neither is usable", () => {
    expect(fromPayload(row({ statusHistory: [{ at: "nonsense" }] }))?.createdAt).toBeUndefined();
  });
});
