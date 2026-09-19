import { describe, it, expect, vi } from "vitest";

vi.mock("../src/ai/gemini", () => ({
  askGemini: vi.fn()
}));

import { askGemini } from "../src/ai/gemini";
import { analyzeWithGemini } from "../src/ai/geminiAnalyzer";

describe("Gemini Analyzer", () => {
  it("returns Gemini analysis when the request succeeds", async () => {
    vi.mocked(askGemini).mockResolvedValue(
      "ANALYZE_CODE`n`nThe source code should be analyzed next."
    );

    const result = await analyzeWithGemini(
      "Project files have been discovered."
    );

    expect(result).toContain("ANALYZE_CODE");
    expect(askGemini).toHaveBeenCalledTimes(1);
  });

  it("falls back to RUN_TESTS when Gemini fails", async () => {
    vi.mocked(askGemini).mockRejectedValue(
      new Error("Gemini unavailable")
    );

    const result = await analyzeWithGemini(
      "Project files have been discovered."
    );

    expect(result).toContain("RUN_TESTS");
    expect(result).toContain(
      "Gemini analysis failed"
    );
  });
});
