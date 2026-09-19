import { describe, it, expect } from "vitest";
import { askAI } from "../src/ai/modelManager";
import { createTask } from "../src/agent/task";

describe("AI Model Manager", () => {
  const task = createTask(
    "Analyze the project"
  );

  it("generates a local plan when the local model is selected", async () => {
    const result = await askAI("local", task);

    expect(result).toContain("1.");
    expect(result).toContain(
      "Inspect the project structure."
    );
  });

  it("uses the local fallback when Gemini is selected", async () => {
    const result = await askAI("gemini", task);

    expect(result).toContain("1.");
    expect(result).toContain(
      "Inspect the project structure."
    );
  });
});
