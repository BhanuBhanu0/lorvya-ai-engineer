import { describe, it, expect, vi } from "vitest";

vi.mock("../src/ai/gemini", () => ({
  askGemini: vi.fn().mockResolvedValue(
    '```javascript\nfunction greet() {\n  return "Hello from LORVYA AI";\n}\n```'
  )
}));

vi.mock("../src/ai/geminiAnalyzer", () => ({
  analyzeWithGemini: vi.fn()
}));

import { runAgent, isEngineeringTask } from "../src/agent/agent";
import { askGemini } from "../src/ai/gemini";
import { analyzeWithGemini } from "../src/ai/geminiAnalyzer";

describe("Live routing regression", () => {
  it("routes the exact standalone greet request to general chat", async () => {
    const task =
      'Write a JavaScript function named greet that returns "Hello from LORVYA AI". Show the code in a fenced JavaScript code block.';

    expect(isEngineeringTask(task)).toBe(false);

    const result = await runAgent(
      task,
      "F:\\Chrome\\files\\AI-Software-Engineer"
    );

    expect(askGemini).toHaveBeenCalledOnce();
    expect(analyzeWithGemini).not.toHaveBeenCalled();
    expect(result).toContain('function greet()');
    expect(result).toContain('Hello from LORVYA AI');
  });
});
