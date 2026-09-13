import { describe, it, expect } from "vitest";
import { generateLocalFix } from "../src/agent/aiFixer";
import { createAgentContext } from "../src/agent/agentContext";

describe("AI Fixer Security", () => {
  it("keeps generated file paths inside the project", () => {
    const context = createAgentContext(
      "Fix the failing test",
      "F:\\Chrome\\files\\AI-Software-Engineer"
    );

    context.currentFilePath = "tests/project.test.ts";
    context.currentFileContent = "test content";

    const fix = generateLocalFix(context);

    expect(fix.filePath).toBe("tests/project.test.ts");
    expect(fix.filePath).not.toContain("..");
  });
});
