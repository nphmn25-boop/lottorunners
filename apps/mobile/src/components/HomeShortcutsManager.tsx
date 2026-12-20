import { useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import type { HomeShortcut, ShortcutCache } from "../home-shortcuts-model";
import type { SavedPlace } from "../workspace-data";
import { Button, ListRow } from "../ui";
import { ErrorText, Field } from "../ui/Forms";
import { colors, fonts } from "../ui/theme";
import { BusinessAddress } from "./BusinessAddress";
import { canPickOnMap } from "./Map";
import type { MapPoint } from "../data";

type Props = {
  visible: boolean;
  onClose: () => void;
  initialShortcutId?: string | null;
  cache: ShortcutCache;
  places: SavedPlace[];
  placesLoaded: boolean;
  online: boolean;
  busy: boolean;
  error: string;
  edit: (change: (items: HomeShortcut[]) => HomeShortcut[]) => Promise<void>;
  savePlace: (input: Omit<SavedPlace, "id">, id?: string) => Promise<SavedPlace>;
  retry: () => Promise<void>;
  retryPlaces: () => Promise<void>;
  resolve: (choice: "local" | "remote") => Promise<void>;
};

export function HomeShortcutsManager(props: Props) {
  const { cache, places, online, busy, error, edit } = props;
  const initial = cache.items.find((item) => item.id === props.initialShortcutId);
  const initialPlace = places.find((place) => place.id === initial?.placeId);
  const [selected, setSelected] = useState<string | null>(initial?.id ?? null);
  const [name, setName] = useState(initial?.name ?? "");
  const [address, setAddress] = useState(initialPlace?.label ?? "");
  const [point, setPoint] = useState<MapPoint | undefined>(initialPlace?.point);
  const [placeName, setPlaceName] = useState(initialPlace?.nickname ?? "");
  const [placeId, setPlaceId] = useState<string | null>(
    props.placesLoaded && !initialPlace ? null : (initial?.placeId ?? null),
  );
  const [addressDirty, setAddressDirty] = useState(false);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(!!initial);
  const disabled = busy || saving;
  const start = (item?: HomeShortcut) => {
    const place = places.find((p) => p.id === item?.placeId);
    setSelected(item?.id ?? null);
    setName(item?.name ?? "");
    setPlaceId(props.placesLoaded && !place ? null : (item?.placeId ?? null));
    setPlaceName(place?.nickname ?? "");
    setAddress(place?.label ?? "");
    setPoint(place?.point);
    setAddressDirty(false);
    setFormError("");
    setEditing(true);
  };
  async function save() {
    if (!name.trim()) {
      setFormError("Enter a shortcut name.");
      return;
    }
    setSaving(true);
    setFormError("");
    try {
      let linkedId = placeId;
      const existing = places.find((p) => p.id === placeId);
      const changed =
        existing &&
        addressDirty &&
        (existing.label !== address.trim() ||
          existing.point.lat !== point?.lat ||
          existing.point.lng !== point?.lng);
      if (changed || (!placeId && (address.trim() || point))) {
        if (!online) throw Error("Connect to create or edit an address.");
        if (!point || !address.trim()) throw Error("Choose an address and its map pin.");
        const saved = await props.savePlace(
          {
            nickname: existing?.nickname ?? (placeName.trim() || name.trim()),
            label: address,
            point,
          },
          existing?.id,
        );
        linkedId = saved.id;
        setPlaceId(saved.id);
      }
      const id = selected ?? `shortcut-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      await edit((items) =>
        selected
          ? items.map((item) =>
              item.id === selected ? { ...item, name: name.trim(), placeId: linkedId } : item,
            )
          : [...items, { id, name: name.trim(), placeId: linkedId }],
      );
      setEditing(false);
    } catch (e) {
      setFormError(e instanceof Error ? e.message : "Could not save the shortcut.");
    } finally {
      setSaving(false);
    }
  }
  const move = (id: string, direction: number) =>
    edit((items) => {
      const next = [...items];
      const index = next.findIndex((item) => item.id === id);
      const to = index + direction;
      if (index < 0 || to < 0 || to >= next.length) return items;
      [next[index], next[to]] = [next[to], next[index]];
      return next;
    }).catch(() => {});
  return (
    <Modal visible={props.visible} animationType="slide" onRequestClose={props.onClose}>
      <View style={styles.screen}>
        <View style={styles.header}>
          <Text accessibilityRole="header" style={styles.heading}>
            Manage shortcuts
          </Text>
          <Pressable accessibilityRole="button" onPress={props.onClose}>
            <Text style={styles.link}>Done</Text>
          </Pressable>
        </View>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
          {cache.conflict ? (
            <>
              <Text style={styles.text}>
                Shortcuts changed on another device. Choose which version to keep.
              </Text>
              <Text style={styles.text}>
                This phone:{" "}
                {cache.items
                  .map(
                    (item) =>
                      item.name +
                      ": " +
                      (places.find((place) => place.id === item.placeId)?.label ??
                        (!props.placesLoaded && item.placeId
                          ? "Address unavailable"
                          : "Choose an address")),
                  )
                  .join("\n") || "No shortcuts"}
              </Text>
              <Text style={styles.text}>
                Account:{" "}
                {cache.conflict.items
                  .map(
                    (item) =>
                      item.name +
                      ": " +
                      (places.find((place) => place.id === item.placeId)?.label ??
                        (!props.placesLoaded && item.placeId
                          ? "Address unavailable"
                          : "Choose an address")),
                  )
                  .join("\n") || "No shortcuts"}
              </Text>
              <Button
                disabled={disabled}
                label="Keep this phone’s shortcuts"
                onPress={() => void props.resolve("local").catch(() => {})}
              />
              <Button
                disabled={disabled}
                label="Keep account shortcuts"
                onPress={() => void props.resolve("remote").catch(() => {})}
              />
            </>
          ) : editing ? (
            <>
              <Field
                label="Shortcut name"
                value={name}
                onChangeText={setName}
                editable={!disabled}
              />
              <Text style={styles.text}>Choose a saved address:</Text>
              {places.map((place) => (
                <ListRow
                  key={place.id}
                  icon="location-outline"
                  title={place.nickname}
                  subtitle={place.label}
                  onPress={() => {
                    setPlaceId(place.id);
                    setPlaceName(place.nickname);
                    setAddress(place.label);
                    setPoint(place.point);
                    setAddressDirty(false);
                  }}
                />
              ))}
              <Text style={styles.text}>
                {placeId ? "Edit linked address" : "Or add an address"}
              </Text>
              {!placeId && (
                <Field
                  label="Saved place name"
                  value={placeName}
                  onChangeText={setPlaceName}
                  editable={!disabled && online}
                />
              )}
              {online && props.placesLoaded ? (
                <BusinessAddress
                  label="Address"
                  value={address}
                  point={point}
                  onChange={(value, position) => {
                    setAddress(value);
                    setPoint(position);
                    setAddressDirty(true);
                  }}
                />
              ) : (
                <Text style={styles.text}>Connect to create or edit an address.</Text>
              )}
              {online && !placeId && !canPickOnMap && !point && (
                <Text style={styles.text}>
                  Map selection is unavailable. Choose an existing saved address or try a supported
                  build.
                </Text>
              )}
              <ErrorText message={formError} />
              <Button label="Save shortcut" disabled={disabled} onPress={() => void save()} />
              <Button
                label="Cancel"
                variant="subtle"
                disabled={disabled}
                onPress={() => setEditing(false)}
              />
            </>
          ) : (
            <>
              {cache.items.map((item, index) => (
                <View key={item.id} style={styles.row}>
                  <Pressable
                    accessibilityRole="button"
                    style={styles.item}
                    disabled={disabled}
                    onPress={() => start(item)}
                  >
                    <Text style={styles.text}>{item.name}</Text>
                    <Text style={styles.muted}>
                      {places.find((p) => p.id === item.placeId)?.label ??
                        (!props.placesLoaded && item.placeId
                          ? "Address unavailable"
                          : "Choose an address")}
                    </Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Move ${item.name} up`}
                    disabled={disabled || index === 0}
                    onPress={() => void move(item.id, -1)}
                  >
                    <Text style={styles.link}>↑</Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Move ${item.name} down`}
                    disabled={disabled || index === cache.items.length - 1}
                    onPress={() => void move(item.id, 1)}
                  >
                    <Text style={styles.link}>↓</Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Remove ${item.name}`}
                    disabled={disabled}
                    onPress={() =>
                      void edit((items) => items.filter((entry) => entry.id !== item.id)).catch(
                        () => {},
                      )
                    }
                  >
                    <Text style={styles.link}>Remove</Text>
                  </Pressable>
                </View>
              ))}
              <Button
                label="Add shortcut"
                disabled={disabled || cache.items.length >= 30}
                onPress={() => start()}
              />
            </>
          )}
          {cache.pending && <Text style={styles.muted}>Changes waiting to sync.</Text>}
          <ErrorText message={error} />
          {!!error && (
            <>
              <Button
                label="Retry sync"
                variant="subtle"
                disabled={disabled || !online}
                onPress={() => void props.retry().catch(() => {})}
              />
              <Button
                label="Refresh saved addresses"
                variant="subtle"
                disabled={disabled || !online}
                onPress={() => void props.retryPlaces().catch(() => {})}
              />
            </>
          )}
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.canvas, paddingTop: 48 },
  header: {
    paddingHorizontal: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  heading: { fontFamily: fonts.bold, fontSize: 22, color: colors.ink },
  content: { padding: 16, gap: 12 },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  item: { flex: 1, minHeight: 48, justifyContent: "center" },
  text: { fontFamily: fonts.medium, color: colors.ink, fontSize: 15 },
  muted: { fontFamily: fonts.regular, color: colors.body, fontSize: 13 },
  link: { fontFamily: fonts.semibold, color: colors.primary, fontSize: 16 },
});
