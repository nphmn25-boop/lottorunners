import Ionicons from "@expo/vector-icons/Ionicons";
import { forwardRef, useState, type ComponentProps, type ReactNode } from "react";
import {
  ActivityIndicator,
  Image,
  ImageBackground,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { fonts } from "../ui/theme";

type IconName = ComponentProps<typeof Ionicons>["name"];
const blue = "#1557FF";
const navy = "#0B1533";
const secondary = "#536176";

export function AuthLayout({
  title,
  detail,
  onBack,
  children,
}: {
  title: string;
  detail?: string;
  onBack: () => void;
  children: ReactNode;
}) {
  return (
    <SafeAreaView edges={["left", "right", "bottom"]} style={styles.screen}>
      <ImageBackground
        source={require("../../assets/auth-background.png")}
        resizeMode="contain"
        style={styles.screen}
      >
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
            <View style={styles.header}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Back"
                onPress={onBack}
                style={styles.back}
              >
                <Ionicons name="arrow-back" size={24} color={navy} />
              </Pressable>
              <View style={styles.brand}>
                <Image
                  source={require("../../assets/lotto-runners-logo.png")}
                  accessible={false}
                  resizeMode="contain"
                  style={styles.logo}
                />
                <Text style={styles.brandText}>Lotto Runners</Text>
              </View>
              <View style={styles.back} />
            </View>
            <View style={styles.form}>
              <View style={styles.heading}>
                <Text accessibilityRole="header" style={styles.title}>
                  {title}
                </Text>
                {!!detail && <Text style={styles.detail}>{detail}</Text>}
              </View>
              {children}
            </View>
            <View pointerEvents="none" style={styles.artSpace} />
          </ScrollView>
        </KeyboardAvoidingView>
      </ImageBackground>
    </SafeAreaView>
  );
}

export const AuthField = forwardRef<
  TextInput,
  TextInputProps & { label: string; icon: IconName; error?: string }
>(function AuthField(
  { label, icon, error, secureTextEntry, onFocus, onBlur, style, ...props },
  ref,
) {
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(false);
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.inputBox, focused && styles.inputFocused, !!error && styles.inputError]}>
        <Ionicons name={icon} size={21} color={navy} style={styles.inputIcon} accessible={false} />
        <TextInput
          ref={ref}
          autoCapitalize={secureTextEntry ? "none" : undefined}
          autoCorrect={secureTextEntry ? false : undefined}
          spellCheck={secureTextEntry ? false : undefined}
          {...props}
          accessibilityLabel={label}
          placeholderTextColor={secondary}
          secureTextEntry={!!secureTextEntry && !visible}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          style={[styles.input, style]}
        />
        {secureTextEntry && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${visible ? "Hide" : "Show"} ${label.toLowerCase()}`}
            onPress={() => setVisible((value) => !value)}
            style={styles.visibility}
          >
            <Ionicons name={visible ? "eye-off-outline" : "eye-outline"} size={23} color={navy} />
          </Pressable>
        )}
      </View>
      {!!error && (
        <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.error}>
          {error}
        </Text>
      )}
    </View>
  );
});

export function AuthSelector<T extends string>({
  label,
  value,
  options,
  disabled,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string; icon: IconName }[];
  disabled?: boolean;
  onChange: (value: T) => void;
}) {
  return (
    <View style={styles.field}>
      {!!label && <Text style={styles.label}>{label}</Text>}
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel={label || "Sign-in method"}
        style={styles.selector}
      >
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <Pressable
              key={option.value}
              accessibilityRole="radio"
              accessibilityState={{ selected, disabled }}
              disabled={disabled}
              onPress={() => onChange(option.value)}
              style={[styles.selectorItem, selected && styles.selectorSelected]}
            >
              <Ionicons
                name={option.icon}
                size={20}
                color={selected ? "#FFFFFF" : navy}
                accessible={false}
              />
              <Text style={[styles.selectorText, selected && styles.selectorTextSelected]}>
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function AuthButton({
  label,
  busy,
  disabled,
  onPress,
}: {
  label: string;
  busy: boolean;
  disabled?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={busy ? `${label}, please wait` : label}
      accessibilityState={{ disabled: !!disabled || busy, busy }}
      disabled={disabled || busy}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        (disabled || busy) && styles.disabled,
        pressed && styles.pressed,
      ]}
    >
      {busy && <ActivityIndicator size="small" color="#FFFFFF" />}
      <Text style={styles.buttonText}>{label}</Text>
      {!busy && (
        <Ionicons
          name="arrow-forward"
          size={22}
          color="#FFFFFF"
          style={styles.arrow}
          accessible={false}
        />
      )}
    </Pressable>
  );
}

export function AuthLink({
  prefix,
  label,
  onPress,
}: {
  prefix?: string;
  label: string;
  onPress: () => void;
}) {
  return (
    <View style={styles.linkRow}>
      {!!prefix && <Text style={styles.linkPrefix}>{prefix} </Text>}
      <Pressable accessibilityRole="link" onPress={onPress} style={styles.linkHit}>
        <Text style={styles.link}>{label}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#FFFFFF" },
  flex: { flex: 1 },
  content: {
    flexGrow: 1,
    width: "100%",
    maxWidth: 560,
    alignSelf: "center",
    paddingHorizontal: 20,
    paddingBottom: 24,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 64,
  },
  back: { width: 48, height: 48, justifyContent: "center", alignItems: "center" },
  brand: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center" },
  logo: { width: 64, height: 64 },
  brandText: { fontFamily: fonts.heavy, color: navy, fontSize: 21, flexShrink: 1 },
  form: { gap: 14, paddingTop: 18 },
  heading: { gap: 4, marginBottom: 4 },
  title: { fontFamily: fonts.heavy, color: navy, fontSize: 30 },
  detail: { fontFamily: fonts.regular, color: secondary, fontSize: 16 },
  field: { gap: 5 },
  label: { fontFamily: fonts.bold, color: navy, fontSize: 15 },
  inputBox: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#D8E1ED",
    borderRadius: 15,
    backgroundColor: "#FFFFFF",
  },
  inputFocused: { borderColor: blue, borderWidth: 2 },
  inputError: { borderColor: "#C53030" },
  inputIcon: { marginHorizontal: 14 },
  input: {
    flex: 1,
    minWidth: 0,
    minHeight: 50,
    paddingVertical: 8,
    paddingRight: 8,
    color: navy,
    fontFamily: fonts.regular,
    fontSize: 16,
  },
  visibility: { width: 48, minHeight: 48, alignItems: "center", justifyContent: "center" },
  error: { color: "#C53030", fontFamily: fonts.regular, fontSize: 13 },
  selector: {
    flexDirection: "row",
    borderRadius: 15,
    backgroundColor: "#E5ECF6",
    overflow: "hidden",
  },
  selectorItem: {
    flex: 1,
    minHeight: 48,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 4,
    borderRadius: 14,
  },
  selectorSelected: { backgroundColor: blue },
  selectorText: { fontFamily: fonts.bold, fontSize: 13, color: navy, flexShrink: 1 },
  selectorTextSelected: { color: "#FFFFFF" },
  button: {
    minHeight: 54,
    borderRadius: 15,
    backgroundColor: blue,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: 48,
  },
  buttonText: { color: "#FFFFFF", fontFamily: fonts.bold, fontSize: 18, textAlign: "center" },
  arrow: { position: "absolute", right: 18 },
  disabled: { opacity: 0.55 },
  pressed: { opacity: 0.8 },
  linkRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "center",
  },
  linkPrefix: { fontFamily: fonts.regular, color: navy, fontSize: 13 },
  linkHit: { minHeight: 48, justifyContent: "center" },
  link: { fontFamily: fonts.bold, color: blue, fontSize: 13 },
  artSpace: { flexGrow: 1, minHeight: 100 },
});
