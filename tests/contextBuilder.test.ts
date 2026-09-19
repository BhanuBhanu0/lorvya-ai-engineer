import {
  describe,
  expect,
  it,
} from "vitest";

import { buildAgentContext } from "../src/agent/contextBuilder";
import { createAgentContext } from "../src/agent/agentContext";

describe("Context Builder", () => {
  it("includes the agent's accumulated memory", () => {
    const context = createAgentContext(
      "Fix the project",
      "F:\\Chrome\\files\\AI-Software-Engineer"
    );

    context.discoveredFiles = [
      "src/agent/agent.ts",
      "src/tools/codeAnalyzer.ts",
    ];

    context.currentFilePath =
      "src/tools/codeAnalyzer.ts";

    context.currentFileContent =
      "export function analyzeCode() {}";

    context.analysisRequests = [
      "Analyze code structure",
    ];

    context.changesMade = [
      "Improved code analyzer",
    ];

    context.testResults = [
      '{"success":true}',
    ];

    context.selectedTools = [
      "projectScanner",
      "fileReader",
      "codeAnalyzer",
    ];

    context.toolHistory = [
      "projectScanner",
      "fileReader",
      "codeAnalyzer",
    ];

    context.currentPlanStep = 4;

    context.completedPlanSteps = [
      1,
      2,
      3,
    ];

    const result =
      buildAgentContext(context);

    expect(result).toContain(
      "Fix the project"
    );

    expect(result).toContain(
      "src/tools/codeAnalyzer.ts"
    );

    expect(result).toContain(
      "Analyze code structure"
    );

    expect(result).toContain(
      "Improved code analyzer"
    );

    expect(result).toContain(
      '{"success":true}'
    );

    expect(result).toContain(
      "projectScanner, fileReader, codeAnalyzer"
    );
  });
});