import { describe, it, expect } from "vitest";
import { makeDecision } from "../src/agent/decisionEngine";
import { createAgentContext } from "../src/agent/agentContext";

describe("Decision Engine - Error Recovery", () => {
it("chooses fileReader when a test fails before investigation", () => {
const context = createAgentContext(
"Fix the failing test",
"F:\Chrome\files\AI-Software-Engineer"
);

context.discoveredFiles.push("tests/project.test.ts");

context.toolHistory.push("projectScanner");

context.currentFilePath = "tests/project.test.ts";

context.testResults.push(
  JSON.stringify({
    success: false,
    command: "npm test",
    exitCode: 1,
    stdout: "tests/project.test.ts: expected 2 to be 1",
    stderr: ""
  })
);

const decision = makeDecision(context);

expect(decision.tool).toBe("fileReader");
expect(decision.targetFile).toBe(
  "tests/project.test.ts"
);

});
});

describe("Decision Engine - Agent Memory", () => {
it("uses known issues to guide recovery", () => {
const context = createAgentContext(
"Fix the failing test",
"F:\Chrome\files\AI-Software-Engineer"
);

context.discoveredFiles.push("tests/project.test.ts");

context.knownIssues.push(
  "tests/project.test.ts: expected 2 to be 1"
);

const decision = makeDecision(context);

expect(decision.tool).toBe("fileReader");

});

it("uses current observations during recovery", () => {
const context = createAgentContext(
"Fix the failing test",
"F:\Chrome\files\AI-Software-Engineer"
);

context.discoveredFiles.push("tests/project.test.ts");

context.observations.push(
  "tests/project.test.ts contains a failing expectation"
);

const decision = makeDecision(context);

expect(decision.tool).toBe("fileReader");

});

it("preserves decision history in the context", () => {
const context = createAgentContext(
"Scan the project",
"F:\Chrome\files\AI-Software-Engineer"
);

context.decisionsMade.push(
  "Initial project scan -> projectScanner"
);

const decision = makeDecision(context);

expect(decision.tool).toBe("projectScanner");

});
});

describe("Decision Engine - Autonomous Verification", () => {
it("chooses testRunner after a code change", () => {
const context = createAgentContext(
"Fix the failing code",
"F:\Chrome\files\AI-Software-Engineer"
);

context.discoveredFiles.push("src/agent/example.ts");

context.toolHistory.push(
  "projectScanner",
  "fileReader",
  "codeAnalyzer",
  "fileEditor"
);

context.currentFilePath = "src/agent/example.ts";

context.currentFileContent =
  "const actualValue = 1;\nconst expectedValue = 1;";

const decision = makeDecision(context);

expect(decision.tool).toBe("testRunner");

});
});

describe("Decision Engine - Autonomous Code Change", () => {
it("chooses fileEditor when the task requires a code change", () => {
const context = createAgentContext(
"Fix the failing code",
"F:\Chrome\files\AI-Software-Engineer"
);

context.discoveredFiles.push("src/agent/example.ts");

context.toolHistory.push(
  "projectScanner",
  "fileReader",
  "codeAnalyzer"
);

context.currentFilePath = "src/agent/example.ts";

context.currentFileContent =
  "const actualValue = 1;\nconst expectedValue = 2;";

const decision = makeDecision(context);

expect(decision.tool).toBe("fileEditor");

});
});

describe("Decision Engine - Recovery Code Change", () => {
it("chooses fileEditor after recovery investigation", () => {
const context = createAgentContext(
"Fix the failing test",
"F:\Chrome\files\AI-Software-Engineer"
);

context.discoveredFiles.push("tests/project.test.ts");

context.toolHistory.push(
  "projectScanner",
  "fileReader",
  "codeAnalyzer"
);

context.currentFilePath = "tests/project.test.ts";

context.currentFileContent =
  "const actualValue = 1;\nconst expectedValue = 2;";

context.testResults.push(
  JSON.stringify({
    success: false,
    command: "npm test",
    exitCode: 1,
    stdout: "tests/project.test.ts: expected 2 to be 1",
    stderr: ""
  })
);

const decision = makeDecision(context);

expect(decision.tool).toBe("fileEditor");
expect(decision.targetFile).toBe(
  "tests/project.test.ts"
);

});
});

describe("Decision Engine - Recovery Verification", () => {
it("chooses testRunner after applying a recovery fix", () => {
const context = createAgentContext(
"Fix the failing test",
"F:\Chrome\files\AI-Software-Engineer"
);

context.discoveredFiles.push("tests/project.test.ts");

context.toolHistory.push(
  "projectScanner",
  "fileReader",
  "codeAnalyzer",
  "fileEditor"
);

context.currentFilePath = "tests/project.test.ts";

context.currentFileContent =
  "const actualValue = 1;\nconst expectedValue = 1;";

context.testResults.push(
  JSON.stringify({
    success: false,
    command: "npm test",
    exitCode: 1,
    stdout: "tests/project.test.ts: expected 2 to be 1",
    stderr: ""
  })
);

const decision = makeDecision(context);

expect(decision.tool).toBe("testRunner");

});
});

describe("Decision Engine - Recovery Verification After Failed Test", () => {
it("returns to recovery after the verification test fails", () => {
const context = createAgentContext(
"Fix the failing test",
"F:\Chrome\files\AI-Software-Engineer"
);

context.discoveredFiles.push("tests/project.test.ts");

context.toolHistory.push(
  "projectScanner",
  "fileReader",
  "codeAnalyzer",
  "fileEditor",
  "testRunner"
);

context.currentFilePath = "tests/project.test.ts";

context.currentFileContent =
  "const actualValue = 1;\nconst expectedValue = 1;";

context.testResults.push(
  JSON.stringify({
    success: false,
    command: "npm test",
    exitCode: 1,
    stdout:
      "tests/project.test.ts: expected 2 to be 1",
    stderr: ""
  })
);

const decision = makeDecision(context);

expect(decision.tool).toBe("fileReader");
expect(decision.targetFile).toBe(
  "tests/project.test.ts"
);

});
});
describe("Decision Engine - Plan Progress", () => {
  it("uses completed plan steps to continue the plan", () => {
    const context = createAgentContext(
      "Analyze the project",
      "F:\\Chrome\\files\\AI-Software-Engineer"
    );

    context.discoveredFiles.push(
      "src/agent/example.ts"
    );

    context.completedPlanSteps.push(1);

    context.toolHistory.push(
      "projectScanner"
    );

    const decision =
      makeDecision(context);

    expect(decision.tool).toBe(
      "fileReader"
    );
  });
});

describe("Decision Engine - Read-Only Safeguard", () => {
  it("reports after analysis when the user explicitly forbids modifications", () => {
    const context = createAgentContext(
      "Inspect the conversation history implementation, report findings, and do not modify any files yet.",
      "F:\\Chrome\\files\\AI-Software-Engineer"
    );

    context.discoveredFiles.push("src/agent/agent.ts");
    context.toolHistory.push(
      "projectScanner",
      "codeAnalyzer"
    );

    context.currentFilePath = "src/agent/agent.ts";
    context.currentFileContent = "export const example = true;";

    const decision = makeDecision(context);

    expect(decision.tool).toBe("report");
    expect(decision.nextAction).toContain("without modifying files");
  });

  it("still allows editing for an explicitly authorized fix", () => {
    const context = createAgentContext(
      "Fix the failing code",
      "F:\\Chrome\\files\\AI-Software-Engineer"
    );

    context.discoveredFiles.push("src/agent/example.ts");
    context.toolHistory.push(
      "projectScanner",
      "fileReader",
      "codeAnalyzer"
    );

    context.currentFilePath = "src/agent/example.ts";
    context.currentFileContent = "const actualValue = 1;";

    const decision = makeDecision(context);

    expect(decision.tool).toBe("fileEditor");
  });
});
