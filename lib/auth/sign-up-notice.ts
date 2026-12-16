export interface SignUpNotice {
  type: "warning" | "error";
  message: string;
}

interface SignUpError {
  status?: number;
  code?: string;
  message?: string;
}

// Better Auth's codes for an email that already has an account
const EXISTING_USER_CODES = [
  "USER_ALREADY_EXISTS",
  "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL",
];

export function isExistingUserCode(code?: string) {
  return code !== undefined && EXISTING_USER_CODES.includes(code);
}

// Turns a failed sign-up into what the form shows. An existing account is only
// a warning, because the user can simply sign in.
export function getSignUpNotice(error: SignUpError): SignUpNotice {
  if (isExistingUserCode(error.code)) {
    return { type: "warning", message: "User already exists." };
  }

  // Browsers accept "ana@example", but Better Auth doesn't, and its message
  // is "[body.email] Invalid email address"
  if (error.message?.startsWith("[body.email]")) {
    return { type: "error", message: "Please enter a valid email address" };
  }

  if (error.status !== undefined && error.status >= 500) {
    return {
      type: "error",
      message: "Something went wrong on our side. Please try again later.",
    };
  }

  return { type: "error", message: error.message || "Failed to sign up" };
}
