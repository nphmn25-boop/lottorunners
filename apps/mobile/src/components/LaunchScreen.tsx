import { useEffect, useRef, useState } from "react";
import {
  AccessibilityInfo,
  Animated,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { fonts } from "../ui/theme";
import { STARTUP_ESTIMATE_SECONDS } from "../startup-state";

const blue = "#1557FF";
const navy = "#0B1533";

export function LaunchScreen({
  fontsLoaded,
  onLayout,
}: {
  fontsLoaded: boolean;
  onLayout?: () => void;
}) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [reduced, setReduced] = useState(true);
  const position = useRef(new Animated.Value(0)).current;
  const trackWidth = Math.min(width * 0.5, 300);
  const logoSize = Math.min(width * 0.47, height * 0.22, 180);

  useEffect(() => {
    let active = true;
    let changed = false;
    const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", (value) => {
      changed = true;
      setReduced(value);
    });
    AccessibilityInfo.isReduceMotionEnabled()
      .then((value) => {
        if (active && !changed) setReduced(value);
      })
      .catch(() => {});
    return () => {
      active = false;
      sub.remove();
    };
  }, []);

  useEffect(() => {
    position.setValue(0);
    if (reduced) return;
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(position, { toValue: 1, duration: 1400, useNativeDriver: true }),
        Animated.timing(position, { toValue: 0, duration: 1400, useNativeDriver: true }),
      ]),
    );
    animation.start();
    return () => animation.stop();
  }, [position, reduced]);

  return (
    <View style={[styles.screen, { paddingBottom: insets.bottom }]} onLayout={onLayout}>
      <ScrollView
        style={styles.mainScroll}
        contentContainerStyle={[styles.main, { paddingTop: Math.min(height * 0.12, 96) }]}
      >
        <View style={styles.brand}>
          <Image
            source={require("../../assets/lotto-runners-logo.png")}
            accessible
            accessibilityLabel="Lotto Runners logo"
            resizeMode="contain"
            style={{ width: logoSize, height: logoSize }}
          />
          <Text style={[styles.name, fontsLoaded && { fontFamily: fonts.heavy }]}>
            Lotto Runners
          </Text>
          <Text style={[styles.tagline, fontsLoaded && { fontFamily: fonts.medium }]}>
            We run for you
          </Text>
        </View>
        <View
          style={styles.loading}
          accessibilityRole="progressbar"
          accessibilityLabel={`Getting things ready. Estimated time: about ${STARTUP_ESTIMATE_SECONDS} seconds.`}
        >
          <View style={[styles.track, { width: trackWidth }]}>
            <Animated.View
              style={[
                styles.segment,
                {
                  width: trackWidth * 0.3,
                  transform: [
                    {
                      translateX: reduced
                        ? trackWidth * 0.35
                        : position.interpolate({
                            inputRange: [0, 1],
                            outputRange: [0, trackWidth * 0.7],
                          }),
                    },
                  ],
                },
              ]}
            />
          </View>
          <Text style={[styles.caption, fontsLoaded && { fontFamily: fonts.medium }]}>
            Getting things ready…
          </Text>
          <Text style={[styles.estimate, fontsLoaded && { fontFamily: fonts.regular }]}>
            Estimated time: about {STARTUP_ESTIMATE_SECONDS} seconds
          </Text>
        </View>
      </ScrollView>
      <Image
        source={require("../../assets/startup-windhoek-supplied.webp")}
        accessible={false}
        resizeMode="cover"
        style={[styles.art, { height: Math.min(height * 0.25, 260) }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#FFFFFF" },
  mainScroll: { flex: 1 },
  main: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
    gap: 32,
  },
  brand: { alignItems: "center", gap: 4 },
  name: { color: navy, fontSize: 30, fontWeight: "800", textAlign: "center" },
  tagline: { color: blue, fontSize: 20, textAlign: "center" },
  loading: { alignItems: "center", gap: 12 },
  track: { height: 8, borderRadius: 4, backgroundColor: "#C9D9FF", overflow: "hidden" },
  segment: { height: 8, borderRadius: 4, backgroundColor: blue },
  caption: { fontSize: 15, color: navy, textAlign: "center" },
  estimate: { fontSize: 13, color: "#475569", textAlign: "center" },
  art: { width: "108%", alignSelf: "center" },
});
