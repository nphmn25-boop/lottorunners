import { toNamibiaE164 } from "./format";

export function signinErrors({
  sms,
  email,
  hasPassword,
  phone,
}: {
  sms: boolean;
  email: string;
  hasPassword: boolean;
  phone: string;
}): Partial<Record<"email" | "password" | "phone", string>> {
  if (sms) return toNamibiaE164(phone) ? {} : { phone: "Enter a valid Namibia mobile number." };
  return {
    ...(!email.trim() ? { email: "Enter your email address." } : {}),
    ...(!hasPassword ? { password: "Enter your password." } : {}),
  };
}
