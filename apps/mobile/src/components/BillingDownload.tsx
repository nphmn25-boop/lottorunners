import { File, Paths } from "expo-file-system";
import { Modal, Platform, ScrollView, Share } from "react-native";
import { ConfirmSheet } from "../ui/feedback/Sheets";
import { useStore } from "../store";
import { Body, Button, Card, Title } from "../ui";
import { ErrorText, useAction } from "../ui/Forms";
import { db, productApiOrigin } from "../supabase";
import { toPreview, toShareText } from "../billing-preview";
import { formatLocalDate } from "../format-date";
import { useState } from "react";

export function BillingDownload({
  kind,
  reference,
}: {
  kind: "receipt" | "invoice";
  reference: string;
}) {
  const { account } = useStore();
  const [uri, setUri] = useState("");
  const [preview, setPreview] = useState<ReturnType<typeof toPreview>>();
  const [sharing, setSharing] = useState(false);
  const title = (kind === "receipt" ? "Receipt " : "Invoice ") + reference;
  const share = () => {
    if (!preview) return;
    // Android ignores `url`, so it would open an empty share sheet without the text.
    void Share.share(
      Platform.OS === "ios"
        ? { url: uri, title: "Lotto Runners " + kind }
        : { message: toShareText(title, preview), title: "Lotto Runners " + kind },
    );
  };
  const download = useAction(async () => {
    setUri("");
    if (!productApiOrigin || !account.session)
      throw Error("PDF downloads are unavailable on this build.");
    const query = new URLSearchParams({ kind, ref: reference });
    const result = await fetch(productApiOrigin + "/api/billing-document?" + query, {
      method: "POST",
      headers: { Authorization: "Bearer " + account.session.access_token },
      redirect: "error",
    });
    if (result.status === 404) throw Error("A verified document is unavailable for this entry.");
    if (!result.ok || result.headers.get("content-type") !== "application/pdf")
      throw Error("Could not download the PDF.");
    const safe = reference.replace(/[^a-zA-Z0-9-]/g, "");
    const file = new File(Paths.cache, kind + "-" + safe + "-" + Date.now() + ".pdf");
    file.create();
    file.write(new Uint8Array(await result.arrayBuffer()));
    // Android's WebView cannot display PDFs, so the preview is drawn from the issued document.
    const stored = await db!
      .from("billing_documents")
      .select("issuer,issued_at,lines")
      .eq("kind", kind)
      .eq("reference", reference)
      .single();
    if (stored.error) throw stored.error;
    setPreview(toPreview(stored.data));
    setUri(file.uri);
  }, "Could not download the PDF.");

  return (
    <>
      <Button
        label={download.busy ? "Preparing PDF…" : "Download " + kind + " PDF"}
        variant="secondary"
        disabled={download.busy}
        onPress={() => download.run()}
      />
      <Modal visible={Boolean(uri)} onRequestClose={() => setUri("")}>
        <ScrollView contentContainerStyle={{ padding: 24, paddingTop: 48, gap: 12 }}>
          <Title>{title}</Title>
          {preview && (
            <>
              <Body>
                {preview.issuer} · Issued {formatLocalDate(preview.issued)}
              </Body>
              {preview.lines.map((line, i) => (
                <Card key={i}>
                  <Body>{line.label}</Body>
                  <Body>
                    {formatLocalDate(line.date)} · {line.amount}
                  </Body>
                </Card>
              ))}
              <Title>Total {preview.total}</Title>
            </>
          )}
          <Button label="Share" onPress={() => setSharing(true)} />
          <Button label="Close" variant="secondary" onPress={() => setUri("")} />
        </ScrollView>
        <ConfirmSheet visible={sharing} title="Share PDF" body="Choose where to share this document." primary={{ label: "Continue", onPress: () => { setSharing(false); share(); } }} secondary={{ label: "Cancel", onPress: () => setSharing(false) }} onClose={() => setSharing(false)} />
      </Modal>
      <ErrorText message={download.error} />
    </>
  );
}
