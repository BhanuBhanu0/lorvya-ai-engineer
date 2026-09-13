import { describe, it, expect } from "vitest";
import { runAgent } from "../src/agent/agent";

describe("AI Software Engineer Agent", () => {
  it(
    "can start the agent and process a simple task",
    async () => {
      const result = await runAgent(
        "Analyze the project and tell me what files are in it.",
        "F:\\Chrome\\files\\AI-Software-Engineer"
      );

      console.log("\n=== AGENT RESULT ===");
      console.log(result);

      expect(result).toBeDefined();
    },
    30000
  );
});