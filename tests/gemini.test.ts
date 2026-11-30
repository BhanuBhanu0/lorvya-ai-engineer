import { describe, test, expect } from "vitest";
import { askGemini } from "../src/ai/gemini";

describe.skipIf(process.env.RUN_LIVE_GEMINI_TESTS !== "1")("Gemini AI live integration", () => {
  test(
    "can communicate with Gemini",
    async () => {
      try {
        const response = await askGemini(
          "Reply with exactly: Gemini connection successful"
        );

        expect(response.trim()).toContain(
          "Gemini connection successful"
        );
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : String(error);

        const lowerMessage =
          message.toLowerCase();

        /*
         * Gemini quota/rate-limit errors.
         */
        if (
          message.includes("429") ||
          message.includes("RESOURCE_EXHAUSTED") ||
          lowerMessage.includes("quota")
        ) {
          console.log(
            "Gemini API quota is currently exhausted."
          );

          console.log(
            "Skipping live Gemini verification for this run."
          );

          return;
        }

        /*
         * Temporary network/DNS errors.
         *
         * These do not necessarily mean that
         * the Gemini integration code is broken.
         */
        if (
          lowerMessage.includes("fetch failed") ||
          lowerMessage.includes("enotfound") ||
          lowerMessage.includes(
            "generativelanguage.googleapis.com"
          ) ||
          lowerMessage.includes(
            "network"
          ) ||
          lowerMessage.includes(
            "eai_again"
          ) ||
          lowerMessage.includes(
            "etimedout"
          ) ||
          lowerMessage.includes("econnreset") ||
          lowerMessage.includes("503") ||
          lowerMessage.includes("unavailable") ||
          lowerMessage.includes("high demand")        ) {
          console.log(
            "Gemini service could not be reached."
          );

          console.log(
            "Skipping live Gemini verification for this run."
          );

          return;
        }

        /*
         * Any other error should still fail the test,
         * because it may indicate a real problem
         * with the Gemini integration.
         */
        throw error;
      }
    },
    30000
  );
});



