import { describe, expect, test } from "vitest";
import { analyzeCodeFile } from "../src/tools/codeAnalyzer";

describe("Code Analyzer", () => {
  test("can analyze a TypeScript source file", () => {
    const result = analyzeCodeFile(
      "src/agent/agent.ts"
    );

    expect(result.file).toContain(
      "src"
    );

    expect(result.lines).toBeGreaterThan(0);

    expect(result.characters).toBeGreaterThan(0);

    expect(result.functions).toBeGreaterThan(0);

    expect(result.imports).toBeGreaterThan(0);

    expect(result.classes).toBeGreaterThanOrEqual(0);
  });
});