import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/**/*.{test,spec}.{ts,tsx,js,jsx}"],
    exclude: [
      "**/node_modules/**",
      "**/backups/**",
      "**/reports/**",
      "**/dist/**",
      "**/build/**"
    ],
    testTimeout: 15000,
    hookTimeout: 15000
  }
});
