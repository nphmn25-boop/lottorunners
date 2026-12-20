import { formatLocalDate } from "./format-date";

export type BillingRow = {
  issuer: string;
  issued_at: string;
  lines: { label: string; amountCents: number; date: string }[];
};

const money = (cents: number) => "N$ " + (cents / 100).toFixed(2);

export function toPreview(row: BillingRow) {
  if (!Array.isArray(row.lines) || !row.lines.length) throw Error("Empty billing document");
  return {
    issuer: row.issuer,
    issued: new Date(row.issued_at),
    lines: row.lines.map((l) => ({
      label: l.label,
      date: new Date(l.date),
      amount: money(l.amountCents),
    })),
    total: money(row.lines.reduce((sum, l) => sum + l.amountCents, 0)),
  };
}

// Android's share sheet takes text only here; attaching the PDF needs a native sharing module.
export function toShareText(title: string, preview: ReturnType<typeof toPreview>) {
  return [
    title,
    preview.issuer,
    "Issued " + formatLocalDate(preview.issued),
    "",
    ...preview.lines.map((l) => [formatLocalDate(l.date), l.label, l.amount].join("  ")),
    "",
    "Total " + preview.total,
  ].join("\n");
}
