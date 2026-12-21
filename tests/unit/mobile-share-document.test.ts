import { describe, expect, it, vi } from "vitest";
import { shareDocument } from "../../apps/mobile/src/share-document";

const doc = { uri: "file:///cache/invoice.pdf", title: "Invoice 2026-11", text: "Total N$ 90.87" };

describe("sharing a billing document", () => {
  it("attaches the PDF when the build has the sharing module", async () => {
    const shareFile = vi.fn().mockResolvedValue(undefined);
    const shareText = vi.fn();
    await shareDocument(doc, async () => ({ shareAsync: shareFile }), shareText);
    expect(shareFile).toHaveBeenCalledWith(doc.uri, {
      mimeType: "application/pdf",
      dialogTitle: doc.title,
    });
    expect(shareText).not.toHaveBeenCalled();
  });

  it("falls back to text in an older build without the module", async () => {
    const shareText = vi.fn();
    await shareDocument(
      doc,
      async () => {
        throw Error("Cannot find native module");
      },
      shareText,
    );
    expect(shareText).toHaveBeenCalledWith(doc.text, doc.title);
  });
});
