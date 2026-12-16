import { APIError, createAuthMiddleware, isAPIError } from "better-auth/api";
import { isExistingUserCode } from "./sign-up-notice";

// Runs after every auth request, but only acts on failed sign-ups.
// Logs a warning when the user already exists, however that was found out.
export const warnAboutExistingUser = createAuthMiddleware(async (ctx) => {
  if (ctx.path !== "/sign-up/email") return;

  const error = ctx.context.returned;
  if (!isAPIError(error)) return;

  const { logger, internalAdapter } = ctx.context;
  const code = error.body?.code;

  if (isExistingUserCode(code)) {
    logger.warn("Sign-up skipped: user already exists");
    return;
  }

  // Two sign-ups with the same email at once: both see that the email is free,
  // then the database rejects the second one. Better Auth only reports that as
  // "Failed to create user", so check whether the user exists by now.
  if (code === "FAILED_TO_CREATE_USER") {
    const existing = await internalAdapter
      .findUserByEmail(ctx.body.email)
      .catch(() => null); // keep the original error if the lookup fails too

    if (existing) {
      logger.warn("Sign-up skipped: user was just created by another request");
      throw new APIError("UNPROCESSABLE_ENTITY", {
        code: "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL",
        message: "User already exists. Use another email.",
      });
    }
  }
});
