import { describe, it, expect } from "vitest";
import { isEngineeringTask } from "../src/agent/agent";

describe("LORVYA task routing", () => {
  it("routes project inspection requests to the engineering workflow", () => {
    expect(isEngineeringTask("Inspect the recent conversation history implementation, identify why LORVYA may forget earlier messages, and report findings. Do not modify files yet.")).toBe(true);
  });

  it("routes codebase reviews to the engineering workflow", () => {
    expect(isEngineeringTask("Review the repository and report your findings without changing files.")).toBe(true);
  });

  it("keeps ordinary general questions in general chat", () => {
    expect(isEngineeringTask("What is the capital of Japan?")).toBe(false);
  });
});
