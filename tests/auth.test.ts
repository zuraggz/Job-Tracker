// Runs the app's real Better Auth setup, with an in-memory database
import { beforeEach, describe, expect, it, vi } from "vitest";
import { auth, getSession } from "@/lib/auth/auth";
import { initializeUserBoard } from "@/lib/init-user-board";

const { db, requestHeaders } = vi.hoisted(() => ({
  db: { user: [], session: [], account: [], verification: [] } as Record<
    string,
    Record<string, unknown>[]
  >,
  requestHeaders: { current: new Headers() },
}));

vi.mock("mongodb", () => ({
  MongoClient: class {
    db() {}
    on() {}
  },
}));
vi.mock("better-auth/adapters/mongodb", async () => {
  const { memoryAdapter } = await import("better-auth/adapters/memory");
  return { mongodbAdapter: () => memoryAdapter(db) };
});
vi.mock("next/headers", () => ({
  headers: async () => requestHeaders.current,
}));
vi.mock("@/lib/init-user-board", () => ({ initializeUserBoard: vi.fn() }));

const USER = {
  name: "Ana",
  email: "ana@example.com",
  password: "password123",
};

function post(path: string, body: object) {
  return auth.handler(
    new Request(`http://localhost:3000/api/auth${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "http://localhost:3000",
      },
      body: JSON.stringify(body),
    })
  );
}

const signUp = (body: object = USER) => post("/sign-up/email", body);

// The database rejects the new user because of the unique index on email
async function failToCreateUser(beforeFailing = () => {}) {
  const { internalAdapter } = await auth.$context;
  vi.spyOn(internalAdapter, "createUser").mockImplementationOnce(async () => {
    beforeFailing();
    throw Object.assign(new Error("E11000 duplicate key error"), {
      code: 11000,
    });
  });
  return internalAdapter;
}

// What another request with the same email would have saved
function addUserFromOtherRequest() {
  db.user.push({ id: "other", name: "Ana", email: USER.email });
}

let warn: ReturnType<typeof vi.spyOn>;
let error: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  for (const table of Object.keys(db)) db[table] = [];
  requestHeaders.current = new Headers();
  vi.mocked(initializeUserBoard).mockReset();
  warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  error = vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("signing up with a new email", () => {
  it("creates the user, their board, and a session", async () => {
    const response = await signUp();

    expect(response.status).toBe(200);
    expect(response.headers.get("set-cookie")).toContain("session_token");
    expect(db.user).toHaveLength(1);
    expect(initializeUserBoard).toHaveBeenCalledExactlyOnceWith(db.user[0].id);
    expect(warn).not.toHaveBeenCalled();
  });

  it("still succeeds when the board can't be created", async () => {
    vi.mocked(initializeUserBoard).mockRejectedValueOnce(new Error("db down"));

    const response = await signUp();

    expect(response.status).toBe(200);
    expect(response.headers.get("set-cookie")).toContain("session_token");
    expect(error).toHaveBeenCalledWith(
      expect.stringContaining("Failed to create the new user's board"),
      expect.any(Error)
    );
  });
});

describe("signing up when the user already exists", () => {
  it.each([USER.email, "ANA@Example.com"])(
    "warns and changes nothing for %s",
    async (email) => {
      await signUp();
      const before = structuredClone(db);

      const response = await signUp({ ...USER, email, password: "different1" });

      expect(response.status).toBe(422);
      expect(await response.json()).toMatchObject({
        code: "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL",
      });
      expect(response.headers.get("set-cookie")).toBeNull();
      expect(db).toEqual(before);
      expect(initializeUserBoard).toHaveBeenCalledOnce();
      expect(warn).toHaveBeenCalledExactlyOnceWith(
        expect.stringContaining("user already exists")
      );
    }
  );

  it("doesn't write the email to the log", async () => {
    await signUp();
    await signUp();

    expect(JSON.stringify(warn.mock.calls)).not.toContain(USER.email);
  });

  it("says so when another request creates the user first", async () => {
    await failToCreateUser(addUserFromOtherRequest);

    const response = await signUp();

    expect(response.status).toBe(422);
    expect(await response.json()).toMatchObject({
      code: "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL",
    });
    expect(warn).toHaveBeenCalledExactlyOnceWith(
      expect.stringContaining("just created by another request")
    );
  });
});

describe("other failed sign-ups", () => {
  it("doesn't blame an existing user when there is none", async () => {
    await failToCreateUser();

    const response = await signUp();

    expect(await response.json()).toMatchObject({
      code: "FAILED_TO_CREATE_USER",
    });
    expect(warn).not.toHaveBeenCalled();
  });

  it("keeps the original error when the lookup fails too", async () => {
    const internalAdapter = await failToCreateUser();
    vi.spyOn(internalAdapter, "findUserByEmail")
      .mockResolvedValueOnce(null) // Better Auth's own check
      .mockRejectedValueOnce(new Error("db down"));

    const response = await signUp();

    expect(response.status).toBe(422);
    expect(await response.json()).toMatchObject({
      code: "FAILED_TO_CREATE_USER",
    });
  });

  it.each([
    // The form depends on the "[body.email]" at the start of this message
    [
      { ...USER, email: "ana@example" },
      { message: expect.stringMatching(/^\[body\.email\]/) },
    ],
    [{ ...USER, password: "short" }, { code: "PASSWORD_TOO_SHORT" }],
    [{ ...USER, password: "x".repeat(129) }, { code: "PASSWORD_TOO_LONG" }],
  ])("leaves validation errors alone (%#)", async (body, expected) => {
    const response = await signUp(body);

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject(expected);
    expect(db.user).toHaveLength(0);
    expect(warn).not.toHaveBeenCalledWith(
      expect.stringContaining("Sign-up skipped")
    );
  });
});

describe("after signing up", () => {
  it("rejects a wrong password as before", async () => {
    await signUp();

    const response = await post("/sign-in/email", {
      email: USER.email,
      password: "wrong-password",
    });

    expect(response.status).toBe(401);
    expect(await response.json()).toMatchObject({
      code: "INVALID_EMAIL_OR_PASSWORD",
    });
  });

  it("getSession returns the user, or null when signed out", async () => {
    expect(await getSession()).toBeNull();

    const response = await signUp();
    const cookies = response.headers
      .getSetCookie()
      .map((cookie) => cookie.split(";")[0]);
    requestHeaders.current = new Headers({ cookie: cookies.join("; ") });

    expect((await getSession())?.user.email).toBe(USER.email);
  });
});
