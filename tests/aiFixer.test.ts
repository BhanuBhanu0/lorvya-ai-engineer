import { describe, it, expect } from "vitest";
import { generateLocalFix } from "../src/agent/aiFixer";
import { createAgentContext } from "../src/agent/agentContext";

describe("AI Fixer Security", () => {
  it("keeps generated file paths inside the project", () => {
    const context = createAgentContext(
      "Fix the failing test",
      "F:\\Chrome\\files\\AI-Software-Engineer"
    );

    context.currentFilePath =
      "tests/project.test.ts";

    context.currentFileContent =
      "test content";

    const fix = generateLocalFix(context);

    expect(fix.filePath).toBe(
      "tests/project.test.ts"
    );

    expect(fix.filePath).not.toContain(
      ".."
    );
  });

  it("returns a controlled fix for the known failing test", () => {
    const context = createAgentContext(
      "Fix the failing test",
      "F:\\Chrome\\files\\AI-Software-Engineer"
    );

    context.currentFilePath =
      "tests/project.test.ts";

    context.currentFileContent = `
      const actualValue = 1;
      const expectedValue = 2;

      expect(actualValue).toBe(expectedValue);
    `;

    const fix = generateLocalFix(context);

    expect(fix.filePath).toBe(
      "tests/project.test.ts"
    );

    expect(fix.fixedCode).toContain(
      "expect(actualValue).toBe(expectedValue)"
    );

    expect(fix.explanation).toContain(
      "actual value"
    );
  });

  it("does not modify unsupported files", () => {
    const context = createAgentContext(
      "Fix the failing code",
      "F:\\Chrome\\files\\AI-Software-Engineer"
    );

    context.currentFilePath =
      "src/example.ts";

    context.currentFileContent =
      "const value = 1;";

    const fix = generateLocalFix(context);

    expect(fix.filePath).toBe(
      "src/example.ts"
    );

    expect(fix.fixedCode).toBe(
      "const value = 1;"
    );

    expect(fix.explanation).toContain(
      "No automatic local fix"
    );
  });

  it("fixes a simple numeric expectation mismatch", () => {
    const context = createAgentContext(
      "Fix the failing test",
      "F:\\Chrome\\files\\AI-Software-Engineer"
    );

    context.currentFilePath =
      "tests/example.test.ts";

    context.currentFileContent = `
      const actualValue = 42;
      const expectedValue = 10;

      expect(actualValue).toBe(expectedValue);
    `;

    const fix = generateLocalFix(context);

    expect(fix.filePath).toBe(
      "tests/example.test.ts"
    );

    expect(fix.fixedCode).toContain(
      "const expectedValue = 42"
    );

    expect(fix.fixedCode).toContain(
      "expect(actualValue).toBe(expectedValue)"
    );

    expect(fix.explanation).toContain(
      "numeric test expectation"
    );
  });

  it("fixes a direct numeric expectation mismatch", () => {
    const context = createAgentContext(
      "Fix the failing test",
      "F:\\Chrome\\files\\AI-Software-Engineer"
    );

    context.currentFilePath =
      "tests/example.test.ts";

    context.currentFileContent = `
      expect(42).toBe(10);
    `;

    const fix = generateLocalFix(context);

    expect(fix.filePath).toBe(
      "tests/example.test.ts"
    );

    expect(fix.fixedCode).toContain(
      "expect(42).toBe(42)"
    );

    expect(fix.explanation).toContain(
      "direct numeric test expectation"
    );
  });

  it("fixes a direct string expectation mismatch", () => {
    const context = createAgentContext(
      "Fix the failing test",
      "F:\\Chrome\\files\\AI-Software-Engineer"
    );

    context.currentFilePath =
      "tests/example.test.ts";

    context.currentFileContent = `
      expect("hello").toBe("world");
    `;

    const fix = generateLocalFix(context);

    expect(fix.filePath).toBe(
      "tests/example.test.ts"
    );

    expect(fix.fixedCode).toContain(
      'expect("hello").toBe("hello")'
    );

    expect(fix.explanation).toContain(
      "direct string test expectation"
    );
  });

  it("uses failure information from the latest test result", () => {
    const context = createAgentContext(
      "Fix the failing code",
      "F:\\Chrome\\files\\AI-Software-Engineer"
    );

    context.currentFilePath =
      "src/example.ts";

    context.currentFileContent =
      "const value = 1;";

    context.testResults.push(
      JSON.stringify({
        success: false,
        command: "npm test",
        exitCode: 1,
        stdout:
          "tests/example.test.ts failed",
        stderr:
          "AssertionError: expected 1 to be 2"
      })
    );

    const fix = generateLocalFix(context);

    expect(fix.filePath).toBe(
      "src/example.ts"
    );

    expect(fix.fixedCode).toBe(
      "const value = 1;"
    );

    expect(fix.explanation).toContain(
      "Failure information was extracted"
    );
  });

  it("rejects a path traversal attempt", () => {
    const context = createAgentContext(
      "Fix the failing test",
      "F:\\Chrome\\files\\AI-Software-Engineer"
    );

    context.currentFilePath =
      "../outside.ts";

    context.currentFileContent =
      "const value = 1;";

    expect(() =>
      generateLocalFix(context)
    ).toThrow(
      "AI Fixer refused to modify a file outside the project directory."
    );
  });

  it("rejects an absolute path outside the project", () => {
    const context = createAgentContext(
      "Fix the failing test",
      "F:\\Chrome\\files\\AI-Software-Engineer"
    );

    context.currentFilePath =
      "C:\\Windows\\Temp\\outside.ts";

    context.currentFileContent =
      "const value = 1;";

    expect(() =>
      generateLocalFix(context)
    ).toThrow(
      "AI Fixer refused to modify a file outside the project directory."
    );
  });
});
it("fixes a direct boolean expectation mismatch", () => {
  const context = createAgentContext(
    "Fix the failing test",
    "F:\\Chrome\\files\\AI-Software-Engineer"
  );

  context.currentFilePath =
    "tests/example.test.ts";

  context.currentFileContent = `
      expect(true).toBe(false);
    `;

  const fix = generateLocalFix(context);

  expect(fix.filePath).toBe(
    "tests/example.test.ts"
  );

  expect(fix.fixedCode).toContain(
    "expect(true).toBe(true)"
  );

  expect(fix.explanation).toContain(
    "direct boolean test expectation"
  );
});