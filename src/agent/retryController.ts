import { AgentContext } from "./agentContext";
import { analyzeFailure } from "./errorRecovery";

export interface RetryState {
  attempt: number;
  maxAttempts: number;
  shouldRetry: boolean;
  reason: string;
}

export function createRetryState(
  maxAttempts: number = 3
): RetryState {
  return {
    attempt: 0,
    maxAttempts,
    shouldRetry: true,
    reason: "No attempts have been made yet.",
  };
}

export function evaluateRetry(
  context: AgentContext,
  state: RetryState
): RetryState {
  console.log("\n=== RETRY CONTROLLER ===");

  const recovery = analyzeFailure(context);

  if (!recovery.hasError) {
    console.log("No error detected.");
    console.log("Retry is not required.");

    return {
      ...state,
      shouldRetry: false,
      reason: "No error detected.",
    };
  }

  const nextAttempt = state.attempt + 1;

  if (nextAttempt >= state.maxAttempts) {
    console.log("Maximum retry attempts reached.");

    return {
      ...state,
      attempt: nextAttempt,
      shouldRetry: false,
      reason:
        "Maximum retry attempts reached. Stopping to prevent an endless loop.",
    };
  }

  console.log(
    `Retry required. Attempt ${nextAttempt} of ${state.maxAttempts}.`
  );

  return {
    ...state,
    attempt: nextAttempt,
    shouldRetry: true,
    reason: recovery.nextAction,
  };
}