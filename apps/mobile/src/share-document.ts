type FileSharing = {
  shareAsync(uri: string, options: { mimeType: string; dialogTitle: string }): Promise<unknown>;
};

// Builds made before expo-sharing was added cannot load it, so they share the text instead.
export async function shareDocument(
  doc: { uri: string; title: string; text: string },
  loadSharing: () => Promise<FileSharing>,
  shareText: (text: string, title: string) => void,
) {
  let sharing: FileSharing;
  try {
    sharing = await loadSharing();
  } catch {
    shareText(doc.text, doc.title);
    return;
  }
  await sharing.shareAsync(doc.uri, { mimeType: "application/pdf", dialogTitle: doc.title });
}
