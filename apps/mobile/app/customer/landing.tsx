import { router } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { AccountEntry, EntryLink } from "../../src/components/AccountEntry";
import { ServiceTileArt } from "../../src/components/BrandArt";
import { useStore } from "../../src/store";
import { Button } from "../../src/ui";
import { colors, fonts } from "../../src/ui/theme";

const services = [
  { label: "Ride", subtitle: "Get a lift", service: "ride" },
  { label: "Errand", subtitle: "Shopping & tasks", service: "errand" },
  { label: "Delivery", subtitle: "Send a parcel", service: "delivery" },
  { label: "Truck", subtitle: "Move large items", service: "truck" },
] as const;

export default function Landing() {
  const { account, selectService, home } = useStore();
  return (
    <AccountEntry
      catalogue
      title={
        <>
          What do you{"\n"}
          <Text style={styles.accent}>need today?</Text>
        </>
      }
      detail={home.city ? `Four ways to get around ${home.city.name}.` : "Four ways to get things done."}
    >
      <View style={styles.grid}>
        {services.map(({ label, subtitle, service }) => (
          <Pressable
            key={label}
            style={styles.tile}
            accessibilityRole="button"
            accessibilityLabel={label + ": sign in to book"}
            onPress={() => {
              selectService(service);
              router.push("/customer/signin");
            }}
          >
            <ServiceTileArt service={service} height={80} />
            <Text style={styles.label}>{label}</Text>
            <Text style={styles.subtitle}>{subtitle}</Text>
          </Pressable>
        ))}
      </View>
      <View style={styles.actions}>
        <Button label="Sign in to book" forward onPress={() => router.push("/customer/signin")} />
        <View style={styles.links}>
          <EntryLink label="Create an account" onPress={() => router.push("/customer/welcome")} />
          {__DEV__ && !account.configured && (
            <EntryLink label="Customer preview" onPress={() => account.setMockSignedIn(true)} />
          )}
        </View>
      </View>
    </AccountEntry>
  );
}

const styles = StyleSheet.create({
  accent: { color: colors.primary },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  tile: {
    flexBasis: "45%",
    flexGrow: 1,
    borderColor: colors.hairline,
    borderWidth: 1,
    borderRadius: 16,
    padding: 8,
    backgroundColor: "#EEF2F7",
  },
  label: { fontFamily: fonts.bold, fontSize: 16, color: colors.ink },
  subtitle: { fontFamily: fonts.regular, fontSize: 13, color: colors.body },
  actions: { marginTop: "auto", paddingTop: 8, gap: 6 },
  links: { flexDirection: "row", justifyContent: "space-between", flexWrap: "wrap", columnGap: 12 },
});
