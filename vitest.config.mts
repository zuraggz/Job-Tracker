import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { "@": import.meta.dirname },
  },
  test: {
    include: ["tests/**/*.test.{ts,tsx}"],
    restoreMocks: true,
    env: {
      MONGODB_URI: "mongodb://localhost:27017/test", // never connected to
      BETTER_AUTH_SECRET: "test-secret-that-is-at-least-32-characters",
      BETTER_AUTH_URL: "http://localhost:3000",
    },
    coverage: {
      // The sign-up code. Add files here as they get tests.
      include: ["app/sign-up/page.tsx", "lib/auth/*.ts"],
      exclude: ["lib/auth/auth-client.ts"], // configuration only
      reporter: ["text", "html"],
      thresholds: {
        perFile: true,
        statements: 90,
        branches: 90,
        functions: 90,
        lines: 90,
      },
    },
  },
});
