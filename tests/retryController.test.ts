import { describe, it, expect } from "vitest";
import {
  createRetryState,
  evaluateRetry
} from "../src/agent/retryController";
import { createAgentContext } from "../src/agent/agentContext";

describe("Retry Controller", () => {
  it("allows a retry when an error is detected", () => {
    const context = createAgentContext(
      "Fix the failing test",
      "F:\\Chrome\\files\\AI-Software-Engineer"
    );

    context.testResults.push(
      JSON.stringify({
        success: false,
        command: "npm test",
        exitCode: 1,
        stdout: "1 test failed",
        stderr: ""
      })
    );

    const state = createRetryState(3);
    const result = evaluateRetry(context, state);

    expect(result.attempt).toBe(1);
    expect(result.shouldRetry).toBe(true);
    expect(result.reason).toBeTruthy();
  });

  it("stops retrying when the maximum attempts are reached", () => {
    const context = createAgentContext(
      "Fix the failing test",
      "F:\\Chrome\\files\\AI-Software-Engineer"
    );

    context.testResults.push(
      JSON.stringify({
        success: false,
        command: "npm test",
        exitCode: 1,
        stdout: "1 test failed",
        stderr: ""
      })
    );

    const state = {
      attempt: 2,
      maxAttempts: 3,
      shouldRetry: true,
      reason: "Previous attempt failed."
    };

    const result = evaluateRetry(context, state);

    expect(result.attempt).toBe(3);
    expect(result.shouldRetry).toBe(false);
    expect(result.reason).toContain(
      "Maximum retry attempts reached"
    );
  });

  it("does not retry when there is no error", () => {
    const context = createAgentContext(
      "Run the tests",
      "F:\\Chrome\\files\\AI-Software-Engineer"
    );

    context.testResults.push(
      JSON.stringify({
        success: true,
        command: "npm test",
        exitCode: 0,
        stdout: "All tests passed",
        stderr: ""
      })
    );

    const state = createRetryState(3);
    const result = evaluateRetry(context, state);

    expect(result.attempt).toBe(0);
    expect(result.shouldRetry).toBe(false);
    expect(result.reason).toBe(
      "No error detected."
    );
  });
  it("retries safely when the latest test result is malformed", () => {
    const context = createAgentContext(
      "Fix the failing test",
      "F:\\Chrome\\files\\AI-Software-Engineer"
    );

    context.testResults.push(
      "THIS IS NOT VALID JSON"
    );

    const state = createRetryState(3);
    const result = evaluateRetry(context, state);

    expect(result.attempt).toBe(1);
    expect(result.shouldRetry).toBe(true);
    expect(result.reason).toContain(
      "Investigate the invalid test result"
    );
  });
});
