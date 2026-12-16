import { describe, expect, it } from "vitest";
import { getSignUpNotice, isExistingUserCode } from "@/lib/auth/sign-up-notice";

describe("isExistingUserCode", () => {
  it.each(["USER_ALREADY_EXISTS", "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL"])(
    "accepts %s",
    (code) => expect(isExistingUserCode(code)).toBe(true)
  );

  it.each([undefined, "", "INVALID_EMAIL"])("rejects %s", (code) =>
    expect(isExistingUserCode(code)).toBe(false)
  );
});

describe("getSignUpNotice", () => {
  it("returns a warning when the user already exists", () => {
    expect(
      getSignUpNotice({
        status: 422,
        code: "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL",
        message: "User already exists. Use another email.",
      })
    ).toEqual({ type: "warning", message: "User already exists." });
  });

  it("keeps the message of other errors the user can fix", () => {
    expect(
      getSignUpNotice({
        status: 400,
        code: "PASSWORD_TOO_SHORT",
        message: "Password too short",
      })
    ).toEqual({ type: "error", message: "Password too short" });
  });

  it("rewrites Better Auth's message for an invalid email", () => {
    expect(
      getSignUpNotice({
        status: 400,
        code: "VALIDATION_ERROR",
        message: "[body.email] Invalid email address",
      })
    ).toEqual({ type: "error", message: "Please enter a valid email address" });
  });

  it("doesn't show the details of a server error", () => {
    const notice = getSignUpNotice({ status: 500, message: "ECONNREFUSED" });

    expect(notice.type).toBe("error");
    expect(notice.message).toMatch(/something went wrong/i);
    expect(notice.message).not.toContain("ECONNREFUSED");
  });

  it.each([{}, { status: 400, message: "" }])(
    "falls back to a general message for %j",
    (error) => {
      expect(getSignUpNotice(error)).toEqual({
        type: "error",
        message: "Failed to sign up",
      });
    }
  );
});
