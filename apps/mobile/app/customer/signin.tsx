import { toNamibiaE164 } from "../../src/format";
import { useEffect, useRef, useState } from "react";
import { Redirect, router, useLocalSearchParams } from "expo-router";
import { useStore } from "../../src/store";
import { useAction, ErrorText } from "../../src/ui/Forms";
import {
  AuthButton,
  AuthField,
  AuthLayout,
  AuthLink,
  AuthSelector,
} from "../../src/components/AuthUI";
import { Button, Body } from "../../src/ui";
import { AccessibilityInfo, Animated, StyleSheet, View, type TextInput } from "react-native";
import { signinErrors } from "../../src/signin-validation";
export default function SignIn() {
  const { account } = useStore();
  const preview = __DEV__ && !account.configured && process.env.EXPO_PUBLIC_AUTH_UI_PREVIEW === "1";
  const canEdit = account.configured || preview;
  const { exchangeCode } = account;
  const { code, sb_flow_id } = useLocalSearchParams<{ code?: string; sb_flow_id?: string }>();
  const [confirmedCode, setConfirmedCode] = useState("");
  const passwordRef = useRef<TextInput>(null);
  const methodOpacity = useRef(new Animated.Value(1)).current;
  const [reducedMotion, setReducedMotion] = useState(true);
  const [submitted, setSubmitted] = useState(false);
  const [email, setEmail] = useState(account.sessionEnded?.email ?? ""),
    [password, setPassword] = useState(""),
    [phone, setPhone] = useState(""),
    [sms, setSms] = useState(false),
    [linkError, setError] = useState(""),
    [previewMessage, setPreviewMessage] = useState("");
  useEffect(() => {
    let active = true;
    let changed = false;
    const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", (value) => {
      changed = true;
      setReducedMotion(value);
    });
    AccessibilityInfo.isReduceMotionEnabled()
      .then((value) => {
        if (active && !changed) setReducedMotion(value);
      })
      .catch(() => {});
    return () => {
      active = false;
      sub.remove();
    };
  }, []);
  useEffect(() => {
    if (!code) return;
    let active = true;
    void exchangeCode(code, sb_flow_id).then(
      () => {
        if (active) setConfirmedCode(code);
      },
      () => {
        if (active) setError("This confirmation link is invalid or expired.");
      },
    );
    return () => {
      active = false;
    };
  }, [code, sb_flow_id, exchangeCode]);
  const {
    run: submit,
    busy,
    error,
    clearError,
  } = useAction(async () => {
    if (sms) {
      const digits = toNamibiaE164(phone);
      if (!digits) throw new Error("Enter a valid Namibia mobile number.");
      await account.beginPhone(digits);
      router.push("/customer/verify");
    } else {
      if (!email.trim() || !password) throw new Error("Enter your email and password.");
      await account.signIn(email.trim(), password);
      setPassword("");
    }
  }, "Sign-in failed.");
  const fieldErrors = submitted ? signinErrors({ sms, email, hasPassword: !!password, phone }) : {};
  function trySubmit() {
    setSubmitted(true);
    if (!Object.keys(signinErrors({ sms, email, hasPassword: !!password, phone })).length) {
      if (preview) setPreviewMessage("Sign-in is unavailable in the local preview.");
      else void submit();
    }
  }
  if (code && confirmedCode === code && account.signedIn) return <Redirect href="/" />;
  return (
    <AuthLayout
      title="Welcome back"
      detail="Sign in to Lotto Runners"
      onBack={() => router.dismissTo("/customer/landing")}
    >
      <AuthSelector<"email" | "phone">
        label=""
        value={sms ? "phone" : "email"}
        disabled={busy}
        options={[
          { value: "email", label: "Email", icon: "mail-outline" },
          { value: "phone", label: "Phone", icon: "phone-portrait-outline" },
        ]}
        onChange={(method) => {
          clearError();
          setPreviewMessage("");
          setSubmitted(false);
          setSms(method === "phone");
          methodOpacity.stopAnimation();
          methodOpacity.setValue(reducedMotion ? 1 : 0);
          if (!reducedMotion)
            Animated.timing(methodOpacity, {
              toValue: 1,
              duration: 160,
              useNativeDriver: true,
            }).start();
        }}
      />
      <Animated.View style={{ opacity: methodOpacity, gap: 14 }}>
        {sms ? (
          <AuthField
            label="Mobile number"
            icon="phone-portrait-outline"
            error={fieldErrors.phone}
            editable={canEdit && !busy}
            autoComplete="tel"
            keyboardType="phone-pad"
            placeholder="081 123 4567"
            value={phone}
            onChangeText={setPhone}
            returnKeyType="done"
            onSubmitEditing={trySubmit}
          />
        ) : (
          <>
            <AuthField
              label="Email address"
              icon="mail-outline"
              error={fieldErrors.email}
              editable={canEdit && !busy}
              autoComplete="email"
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              placeholder="you@example.com"
              value={email}
              onChangeText={setEmail}
              returnKeyType="next"
              blurOnSubmit={false}
              onSubmitEditing={() => passwordRef.current?.focus()}
            />
            <AuthField
              ref={passwordRef}
              label="Password"
              icon="lock-closed-outline"
              error={fieldErrors.password}
              autoCapitalize="none"
              editable={canEdit && !busy}
              autoComplete="current-password"
              secureTextEntry
              value={password}
              onChangeText={setPassword}
              onSubmitEditing={trySubmit}
              returnKeyType="go"
            />
          </>
        )}
      </Animated.View>
      {!sms && canEdit && (
        <View style={styles.recovery}>
          <AuthLink
            label="Forgot password?"
            onPress={() => router.push("/customer/forgot-password")}
          />
        </View>
      )}
      {__DEV__ && !account.configured && !preview && (
        <Body muted>
          Sign-in is unavailable right now. You can explore the customer preview below.
        </Body>
      )}
      <ErrorText
        message={
          error ||
          linkError ||
          previewMessage ||
          (account.sessionEnded ? "Your session ended. Sign in again." : "")
        }
      />
      <AuthButton
        label={sms ? "Send verification code" : "Sign in"}
        busy={busy}
        disabled={!canEdit}
        onPress={trySubmit}
      />
      <View style={styles.links}>
        <AuthLink
          prefix="New to Lotto Runners?"
          label="Create an account"
          onPress={() => router.push("/customer/welcome")}
        />
        {__DEV__ && !account.configured && !preview && (
          <AuthLink label="Customer preview" onPress={() => account.setMockSignedIn(true)} />
        )}
      </View>
      {code && account.signedIn && (
        <Button label="Back to account" onPress={() => router.replace("/")} />
      )}
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  links: { gap: 4 },
  recovery: { alignSelf: "flex-end" },
});
