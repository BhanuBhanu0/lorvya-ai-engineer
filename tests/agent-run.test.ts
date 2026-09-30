import {
  describe,
  it,
  expect,
  vi
} from "vitest";

vi.mock("../src/ai/geminiAnalyzer", () => ({
  analyzeWithGemini: vi.fn().mockResolvedValue(
    "SCAN_PROJECT"
  )
}));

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

  it("rejects an empty task", async () => {
    await expect(
      runAgent(
        "",
        "F:\\Chrome\\files\\AI-Software-Engineer"
      )
    ).rejects.toThrow();
  });

  it("rejects a whitespace-only task", async () => {
    await expect(
      runAgent(
        "   ",
        "F:\\Chrome\\files\\AI-Software-Engineer"
      )
    ).rejects.toThrow();
  });

  it("rejects an empty project path", async () => {
    await expect(
      runAgent(
        "Analyze the project.",
        ""
      )
    ).rejects.toThrow();
  });

  it("rejects a non-existent project path", async () => {
    await expect(
      runAgent(
        "Analyze the project.",
        "F:\\Chrome\\files\\AI-Software-Engineer\\does-not-exist"
      )
    ).rejects.toThrow(
      "Project path does not exist"
    );
  });

  it("rejects a project path that points to a file", async () => {
    await expect(
      runAgent(
        "Analyze the project.",
        "F:\\Chrome\\files\\AI-Software-Engineer\\package.json"
      )
    ).rejects.toThrow(
      "Project path must be a directory"
    );
  });
});