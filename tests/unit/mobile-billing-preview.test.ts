import { describe, expect, it } from "vitest";
import { toPreview, toShareText } from "../../apps/mobile/src/billing-preview";

describe("invoice preview", () => {
  it("turns a stored billing document into lines and a total", () => {
    const preview = toPreview({
      issuer: "Lotto Runners",
      issued_at: "2026-12-20T12:43:00Z",
      lines: [
        { label: "Booking a (full)", amountCents: 9087, date: "2026-11-18T08:00:00Z" },
        { label: "Booking b (full)", amountCents: 5, date: "2026-11-19T08:00:00Z" },
      ],
    });
    expect(preview.issuer).toBe("Lotto Runners");
    expect(preview.lines.map((l) => l.amount)).toEqual(["N$ 90.87", "N$ 0.05"]);
    expect(preview.total).toBe("N$ 90.92");
  });

  it("writes the whole document as shareable text", () => {
    const text = toShareText(
      "Invoice 2026-11",
      toPreview({
        issuer: "Lotto Runners",
        issued_at: "2026-12-20T12:00:00Z",
        lines: [{ label: "Booking a", amountCents: 9087, date: "2026-11-18T08:00:00Z" }],
      }),
    );
    expect(text).toBe(
      [
        "Invoice 2026-11",
        "Lotto Runners",
        "Issued 20/12/2026",
        "",
        "18/11/2026  Booking a  N$ 90.87",
        "",
        "Total N$ 90.87",
      ].join("\n"),
    );
  });

  it("refuses a document without lines instead of showing an empty page", () => {
    expect(() =>
      toPreview({ issuer: "x", issued_at: "2026-12-20T00:00:00Z", lines: [] }),
    ).toThrow();
  });
});
