import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { MongoClient } from "mongodb";
import { headers } from "next/headers";
import { initializeUserBoard } from "../init-user-board";
import { warnAboutExistingUser } from "./existing-user-hook";

const client = new MongoClient(process.env.MONGODB_URI!);
const db = client.db();

export const auth = betterAuth({
  database: mongodbAdapter(db, {
    client,
  }),
  session: {
    cookieCache: {
      enabled: true,
      maxAge: 60 * 60,
    },
  },
  emailAndPassword: {
    enabled: true,
  },
  hooks: {
    after: warnAboutExistingUser,
  },
  databaseHooks: {
    user: {
      create: {
        after: async (user) => {
          // The account is already saved here, so an error would tell the user
          // that sign-up failed, and "User already exists" when they try again.
          // The dashboard creates the board if it's missing.
          try {
            await initializeUserBoard(user.id);
          } catch (err) {
            console.error("Failed to create the new user's board: ", err);
          }
        },
      },
    },
  },
});

export async function getSession() {
  const result = await auth.api.getSession({
    headers: await headers(),
  });

  return result;
}
