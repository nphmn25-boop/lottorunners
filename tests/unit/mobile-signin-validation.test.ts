import { describe, expect, it } from "vitest";
import { signinErrors } from "../../apps/mobile/src/signin-validation";

describe("mobile sign-in validation", () => {
  it("shows missing email and password independently", () => {
    expect(signinErrors({ sms: false, email: "", hasPassword: false, phone: "" })).toEqual({
      email: "Enter your email address.",
      password: "Enter your password.",
    });
    expect(
      signinErrors({ sms: false, email: "example@example.test", hasPassword: true, phone: "" }),
    ).toEqual({});
  });
  it("validates the phone method without requiring email fields", () => {
    expect(signinErrors({ sms: true, email: "", hasPassword: false, phone: "123" })).toEqual({
      phone: "Enter a valid Namibia mobile number.",
    });
    expect(signinErrors({ sms: true, email: "", hasPassword: false, phone: "0811234567" })).toEqual(
      {},
    );
  });
});
