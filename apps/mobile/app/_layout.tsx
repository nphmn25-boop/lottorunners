import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Pressable, Text, View } from "react-native";
import * as NativeSplash from "expo-splash-screen";
import { BrandArt } from "../src/components/BrandArt";
import { LaunchScreen } from "../src/components/LaunchScreen";
import type { Account } from "../src/account";
import { nativeSplashReady, startStartupWait, startupView } from "../src/startup-state";
import { AccountEntry } from "../src/components/AccountEntry";
import {
  useFonts,
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
} from "@expo-google-fonts/plus-jakarta-sans";
import {
  Stack,
  SplashScreen,
  router,
  useGlobalSearchParams,
  usePathname,
  useSegments,
  type ErrorBoundaryProps,
} from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Body, Button, ListRow, Title } from "../src/ui";
import { AccountActions } from "../src/components/AccountActions";
import { StoreProvider, useStore } from "../src/store";
import { colors, fonts } from "../src/ui/theme";

import { reportError } from "../src/report";
import { NetworkProvider, useNetwork } from "../src/network";
import { OfflineBanner } from "../src/ui/OfflineBanner";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { ToastProvider } from "../src/ui/feedback/Toast";
import { PermissionHost } from "../src/ui/feedback/PermissionHost";

export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  useEffect(() => {
    reportError(error, "root boundary");
  }, [error]);
  return (
    <View
      style={{
        flex: 1,
        justifyContent: "center",
        padding: 24,
        gap: 16,
        backgroundColor: "#FFFFFF",
      }}
    >
      <BrandArt name="logo" size={100} />
      <Title>Something went wrong</Title>
      <Body>Please try again.</Body>
      <Button
        label="Try again"
        onPress={() => {
          void retry();
        }}
      />
      <Button
        label="Go home"
        variant="secondary"
        onPress={() => {
          void retry().then(() => router.replace("/"));
        }}
      />
    </View>
  );
}

void SplashScreen.preventAutoHideAsync().catch(() => {});
function StartupGate({ account, fontsLoaded, splashDismissed, onScreenLayout }: { account: Account; fontsLoaded: boolean; splashDismissed: boolean; onScreenLayout: () => void }) {
  const { online } = useNetwork();
  const [timedOut, setTimedOut] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [loadingLaidOut, setLoadingLaidOut] = useState(false);
  const previousOnline = useRef(online);
  const latest = useRef({ account, timedOut });
  latest.current = { account, timedOut };
  useEffect(() => {
    if (!splashDismissed || !loadingLaidOut || account.ready || account.failure) return;
    return startStartupWait(() => setTimedOut(true));
  }, [attempt, splashDismissed, loadingLaidOut, account.ready, account.failure]);
  useEffect(() => {
    const reconnected = !previousOnline.current && online;
    previousOnline.current = online;
    if (reconnected && (latest.current.account.failure || latest.current.timedOut)) {
      setTimedOut(false);
      setLoadingLaidOut(false);
      setAttempt((n) => n + 1);
      latest.current.account.retry();
    }
  }, [online]);
  if (startupView(account.ready, !!account.failure, timedOut) === "retry") {
    return <View onLayout={onScreenLayout} style={{ flex: 1, justifyContent: "center", padding: 24, gap: 16, backgroundColor: "#FFFFFF" }}>
      <Text accessibilityRole="header" style={{ fontFamily: fonts.bold, color: colors.ink, fontSize: 24 }}>
        {online ? "Couldn't reach Lotto Runners" : "You're offline"}
      </Text>
      <Text style={{ fontFamily: fonts.regular, color: colors.body, fontSize: 16 }}>Please check your connection and try again.</Text>
      <Pressable accessibilityRole="button" onPress={() => { setTimedOut(false); setLoadingLaidOut(false); setAttempt((n) => n + 1); account.retry(); }}
        style={{ backgroundColor: colors.primary, borderRadius: 16, padding: 16, alignItems: "center" }}>
        <Text style={{ color: "#FFFFFF", fontFamily: fonts.bold }}>Retry</Text>
      </Pressable>
      {account.session && <Pressable accessibilityRole="button" onPress={() => { void account.signOut(); }}><Text style={{ color: colors.primary, fontFamily: fonts.semibold }}>Sign out</Text></Pressable>}
    </View>;
  }
  return <LaunchScreen fontsLoaded={fontsLoaded} onLayout={() => { setLoadingLaidOut(true); onScreenLayout(); }} />;
}
function Navigator({ fontsReady, fontsLoaded }: { fontsReady: boolean; fontsLoaded: boolean }) {
  const { account, role } = useStore();
  const pathname = usePathname();
  const params = useGlobalSearchParams();
  const lastRoute = useRef("/");
  const expiryHandled = useRef(false);
  if (account.signedIn && !account.sessionEnded) {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (typeof value === "string" && !/code|token|password|secret/i.test(key)) query.append(key, value);
    }
    lastRoute.current = pathname + (query.toString() ? `?${query.toString()}` : "");
  }
  useEffect(() => {
    if (!account.sessionEnded) { expiryHandled.current = false; return; }
    if (!account.session && !expiryHandled.current) {
      expiryHandled.current = true;
      router.replace("/customer/signin");
    } else if (account.signedIn && account.profile && expiryHandled.current) {
      const destination = account.session?.user.id === account.sessionEnded.userId ? lastRoute.current : "/";
      account.clearSessionEnded();
      router.replace(destination as never);
    }
  }, [account.sessionEnded, account.session, account.signedIn, account.profile]);
  const segments: string[] = useSegments();
  const { code } = useGlobalSearchParams();
  const screen = segments[segments.length - 1];
  if (!fontsReady) return null;
  if (!account.ready) return <LaunchScreen fontsLoaded={fontsLoaded} />;
  const authLink = screen === "reset-password" || (screen === "signin" && typeof code === "string");
  if (account.roleChoices.length && !authLink)
    return (
      <AccountEntry title="Choose your role" detail="These roles are linked to your account.">
        {account.roleChoices.map((role) => (
          <ListRow
            key={role}
            title={role.charAt(0).toUpperCase() + role.slice(1)}
            subtitle={
              {
                customer: "Book and track a service",
                runner: "View your jobs",
                business: "Manage dispatches",
                admin: "Open administration",
              }[role]
            }
            onPress={() => account.chooseRole(role)}
          />
        ))}
        <AccountActions signOutOnly />
      </AccountEntry>
    );
  const signedIn = account.signedIn && !account.recovering;
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={signedIn}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="help" />
        <Stack.Screen name="notifications" />
      </Stack.Protected>
      <Stack.Protected guard={signedIn && role === "runner"}>
        <Stack.Screen name="runner" />
      </Stack.Protected>
      <Stack.Protected guard={signedIn && role === "business"}>
        <Stack.Screen name="business" />
      </Stack.Protected>
      <Stack.Screen name="customer" />
    </Stack>
  );
}
export default function RootLayout() {
  const [loaded, error] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });
  const [fontTimedOut, setFontTimedOut] = useState(false);
  const [laidOut, setLaidOut] = useState(false);
  const [contentLaidOut, setContentLaidOut] = useState(false);
  const [splashDismissed, setSplashDismissed] = useState(false);
  const splashHidden = useRef(false);
  const previewMode = __DEV__ ? process.env.EXPO_PUBLIC_STARTUP_PREVIEW : undefined;
  const previewFonts = previewMode === "fonts";
  const fontsReady = !previewFonts && !!(loaded || error || fontTimedOut);
  const previewStartup = previewMode === "1" || previewMode === "pending" || previewFonts;
  useEffect(() => {
    let active = true;
    let changed = false;
    const setMotion = (reduced: boolean) => NativeSplash.setOptions({ fade: !reduced, duration: 200 });
    const subscription = AccessibilityInfo.addEventListener("reduceMotionChanged", (value) => {
      changed = true;
      setMotion(value);
    });
    AccessibilityInfo.isReduceMotionEnabled().then((value) => {
      if (active && !changed) setMotion(value);
    }).catch(() => {});
    return () => { active = false; subscription.remove(); };
  }, []);
  useEffect(() => {
    if (loaded || error) return;
    const timeout = setTimeout(() => setFontTimedOut(true), 8000);
    return () => clearTimeout(timeout);
  }, [loaded, error]);
  useEffect(() => {
    if (nativeSplashReady(laidOut, contentLaidOut) && !splashHidden.current) {
      splashHidden.current = true;
      void SplashScreen.hideAsync().catch(() => {}).finally(() => setSplashDismissed(true));
    }
  }, [laidOut, contentLaidOut]);
  return (
    <SafeAreaProvider>
      <ToastProvider>
        <NetworkProvider>
        <StatusBar style="dark" />
        <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: "#FFFFFF" }} onLayout={() => setLaidOut(true)}>
          <OfflineBanner />
          <StoreProvider startupResourcesReady={fontsReady && !previewStartup} renderStartup={(account) => <StartupGate account={previewMode === "pending" ? { ...account, ready: false, failure: "" } : account} fontsLoaded={!!loaded && !previewFonts} splashDismissed={splashDismissed} onScreenLayout={() => setContentLaidOut(true)} />}>
            <View style={{ flex: 1 }} onLayout={() => setContentLaidOut(true)}>
              <Navigator fontsReady={fontsReady} fontsLoaded={!!loaded} />
              <PermissionHost />
            </View>
          </StoreProvider>
        </SafeAreaView>
        </NetworkProvider>
      </ToastProvider>
    </SafeAreaProvider>
  );
}
