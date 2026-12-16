import { createAuthMiddleware } from "better-auth/api";
import { getSessionCookie } from "better-auth/cookies";
import { MongoClient } from "mongodb";

export const client = new MongoClient(process.env.MONGODB_URI!);

let connectionClosed = false;

client.on("topologyClosed", () => {
  connectionClosed = true;
});

// Runs before every auth request. If the first connection fails, the MongoDB
// driver keeps using the closed connection, and every later request fails with
// "Topology is closed" until the server restarts. Only connect() replaces it.
export const reconnectIfClosed = createAuthMiddleware(async (ctx) => {
  if (!connectionClosed) return;

  // Signed-out visitors don't need the database to learn that they're signed out
  if (
    ctx.path === "/get-session" &&
    !(ctx.headers && getSessionCookie(ctx.headers))
  ) {
    return;
  }

  await client.connect(); // throws the real reason if it fails again
  connectionClosed = false;
});
