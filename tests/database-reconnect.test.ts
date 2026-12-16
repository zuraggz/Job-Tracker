// Uses the app's real auth setup and the real MongoDB driver
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { startFakeMongo } from "./fake-mongo";

vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("@/lib/init-user-board", () => ({ initializeUserBoard: vi.fn() }));

type FakeMongo = Awaited<ReturnType<typeof startFakeMongo>>;

let port: number;
let database: FakeMongo | undefined;
let auth: typeof import("@/lib/auth/auth").auth;
let error: ReturnType<typeof vi.spyOn>;

beforeEach(async () => {
  // Find a free port, and leave it closed: the database starts unreachable
  const temporary = await startFakeMongo(0);
  port = temporary.port;
  await temporary.stop();

  vi.stubEnv(
    "MONGODB_URI",
    `mongodb://127.0.0.1:${port}/test?serverSelectionTimeoutMS=300`
  );
  vi.resetModules();
  ({ auth } = await import("@/lib/auth/auth"));
  error = vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(async () => {
  await database?.stop();
  database = undefined;
  vi.unstubAllEnvs();
});

const get = (path: string, headers = {}) =>
  auth.handler(
    new Request(`http://localhost:3000/api/auth${path}`, { headers })
  );

// Looks up a token that doesn't exist, then redirects
const readDatabase = () =>
  get("/reset-password/unknown?callbackURL=%2Fsign-in");

const logged = () =>
  error.mock.calls.flat().map((value: unknown) => String(value)).join("\n");

it("recovers when the first connection failed", async () => {
  expect((await readDatabase()).status).toBe(500);

  database = await startFakeMongo(port);

  const response = await readDatabase();
  expect(response.status).toBe(302);
  expect(response.headers.get("location")).toContain("INVALID_TOKEN");
});

it("keeps logging the real reason while the database is down", async () => {
  await readDatabase();
  error.mockClear();

  expect((await readDatabase()).status).toBe(500);
  expect(logged()).toContain("ECONNREFUSED");
  expect(logged()).not.toContain("Topology is closed");
});

it("doesn't need the database for signed-out visitors", async () => {
  await readDatabase();

  const response = await get("/get-session");
  expect(response.status).toBe(200);
  expect(await response.json()).toBeNull();
});

it("recovers for signed-in visitors too", async () => {
  await readDatabase();
  database = await startFakeMongo(port);

  // An invalid session cookie still gets a lookup, and is then signed out
  const response = await get("/get-session", {
    cookie: "better-auth.session_token=unknown",
  });

  expect(response.status).toBe(200);
  expect((await readDatabase()).status).toBe(302);
});

it("recovers the separate connection that boards and jobs use", async () => {
  const { default: connectDB } = await import("@/lib/db");
  await expect(connectDB()).rejects.toThrow("ECONNREFUSED");

  database = await startFakeMongo(port);

  const mongoose = await connectDB();
  const boards = mongoose.connection.collection("boards");
  expect(await boards.findOne({})).toBeNull();
  await mongoose.disconnect();
});
