import { describe, it, expect } from "vitest";
import { isEngineeringTask } from "../src/agent/agent";
import { isAppCreationTask } from "../src/agent/appCreator";

describe("LORVYA task routing", () => {
  it("routes project inspection requests to engineering", () => {
    expect(
      isEngineeringTask(
        "Inspect the recent conversation history implementation, identify why LORVYA may forget earlier messages, and report findings. Do not modify files yet.",
      ),
    ).toBe(true);
  });

  it("routes codebase reviews to engineering", () => {
    expect(
      isEngineeringTask(
        "Review the repository and report your findings without changing files.",
      ),
    ).toBe(true);
  });

  it("routes standalone function examples to general chat", () => {
    expect(
      isEngineeringTask(
        'Write a JavaScript function named greet that returns "Hello from LORVYA AI". Show the code in a fenced JavaScript code block.',
      ),
    ).toBe(false);
  });

  it("routes calculator app requests to engineering", () => {
    const task = "Create a simple calculator app using HTML, CSS and JavaScript.";
    expect(isEngineeringTask(task)).toBe(true);
    expect(isAppCreationTask(task)).toBe(true);
  });

  it("does not classify general questions as engineering tasks", () => {
    expect(isEngineeringTask("What is the capital of Japan?")).toBe(false);
    expect(isAppCreationTask("What is the capital of Japan?")).toBe(false);
  });
});