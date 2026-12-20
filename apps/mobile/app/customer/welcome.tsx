import { toNamibiaE164 } from "../../src/format";
import { useRef, useState } from "react";
import { router } from "expo-router";
import { useStore } from "../../src/store";
import { useAction, ErrorText } from "../../src/ui/Forms";
import { Body } from "../../src/ui";
import type { TextInput } from "react-native";
import { validateSignup, signupDraft } from "../../src/signup-form";
import {
  AuthButton,
  AuthField,
  AuthLayout,
  AuthLink,
  AuthSelector,
} from "../../src/components/AuthUI";

export default function Welcome() {
  const s = useStore();
  const preview =
    __DEV__ && !s.account.configured && process.env.EXPO_PUBLIC_AUTH_UI_PREVIEW === "1";
  const canEdit = s.account.configured || preview;
  const emailRef = useRef<TextInput>(null);
  const phoneRef = useRef<TextInput>(null);
  const passwordRef = useRef<TextInput>(null);
  const confirmRef = useRef<TextInput>(null);
  const [role, setRole] = useState<"customer" | "runner" | "business">(signupDraft.role);
  const [message, setMessage] = useState("");
  const [name, setName] = useState(signupDraft.name);
  const [email, setEmail] = useState(signupDraft.email),
    [phone, setPhone] = useState(signupDraft.phone),
    [password, setPassword] = useState(signupDraft.password),
    [confirm, setConfirm] = useState(signupDraft.confirm);
  Object.assign(signupDraft, { role, name, email, phone, password, confirm });
  const [submitted, setSubmitted] = useState(false);
  const errors = submitted ? validateSignup({ role, name, email, phone, password, confirm }) : {};
  const {
    run: submit,
    busy,
    error,
  } = useAction(async () => {
    const mobile = toNamibiaE164(phone);
    setMessage("");
    const signedIn = await s.account.register(email.trim(), password, mobile!, role, name);
    setPassword("");
    setConfirm("");
    Object.assign(signupDraft, { name: "", email: "", phone: "", password: "", confirm: "" });
    if (!signedIn) setMessage("Check your email to confirm your account.");
  }, "Registration failed.");
  function submitSignup() {
    setSubmitted(true);
    if (!Object.keys(validateSignup({ role, name, email, phone, password, confirm })).length) {
      if (preview) setMessage("Account creation is unavailable in the local preview.");
      else void submit();
    }
  }
  return (
    <AuthLayout title="Create an account" onBack={() => router.dismissTo("/customer/landing")}>
      <AuthSelector<"customer" | "runner" | "business">
        label="Account type"
        value={role}
        disabled={busy}
        options={[
          { value: "customer", label: "Customer", icon: "person-outline" },
          { value: "runner", label: "Runner", icon: "walk-outline" },
          { value: "business", label: "Business", icon: "briefcase-outline" },
        ]}
        onChange={setRole}
      />

      <AuthField
        error={errors.name}
        label={role === "business" ? "Company name" : "Full name"}
        icon={role === "business" ? "business-outline" : "person-outline"}
        placeholder={role === "business" ? "Your company name" : "Your full name"}
        autoComplete={role === "business" ? undefined : "name"}
        maxLength={120}
        value={name}
        editable={canEdit && !busy}
        onChangeText={setName}
        returnKeyType="next"
        blurOnSubmit={false}
        onSubmitEditing={() => emailRef.current?.focus()}
      />
      <AuthField
        ref={emailRef}
        error={errors.email}
        label="Email address"
        icon="mail-outline"
        placeholder="you@example.com"
        autoComplete="email"
        autoCorrect={false}
        autoCapitalize="none"
        keyboardType="email-address"
        value={email}
        editable={canEdit && !busy}
        onChangeText={setEmail}
        returnKeyType="next"
        blurOnSubmit={false}
        onSubmitEditing={() => phoneRef.current?.focus()}
      />
      <AuthField
        ref={phoneRef}
        error={errors.phone}
        label="Mobile number"
        icon="phone-portrait-outline"
        placeholder="081 123 4567"
        autoComplete="tel"
        keyboardType="phone-pad"
        value={phone}
        editable={canEdit && !busy}
        onChangeText={setPhone}
        returnKeyType="next"
        blurOnSubmit={false}
        onSubmitEditing={() => passwordRef.current?.focus()}
      />
      <AuthField
        ref={passwordRef}
        error={errors.password}
        label="Password"
        icon="lock-closed-outline"
        placeholder="At least 8 characters"
        secureTextEntry
        value={password}
        editable={canEdit && !busy}
        onChangeText={setPassword}
        autoComplete="new-password"
        returnKeyType="next"
        blurOnSubmit={false}
        onSubmitEditing={() => confirmRef.current?.focus()}
      />
      <Body muted>Use at least eight characters for your password.</Body>
      <AuthField
        ref={confirmRef}
        error={errors.confirm}
        label="Confirm password"
        icon="lock-closed-outline"
        placeholder="Repeat password"
        secureTextEntry
        value={confirm}
        editable={canEdit && !busy}
        onChangeText={setConfirm}
        autoComplete="new-password"
        returnKeyType="done"
        onSubmitEditing={submitSignup}
      />
      {!s.account.configured && !preview && (
        <Body muted>Account creation is currently unavailable. Please try again later.</Body>
      )}
      <ErrorText message={error} />
      {!!message && <Body>{message}</Body>}
      <AuthButton busy={busy} disabled={!canEdit} label="Create account" onPress={submitSignup} />
      <AuthLink
        prefix="Already have an account?"
        label="Sign in"
        onPress={() => router.dismissTo("/customer/signin")}
      />
    </AuthLayout>
  );
}
