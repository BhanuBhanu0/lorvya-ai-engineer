import { AgentContext } from "./agentContext";

export interface RecoveryDecision {
  hasError: boolean;
  errorMessage: string;
  nextAction: string;
  recommendedTool: string;
}

export function analyzeFailure(
  context: AgentContext
): RecoveryDecision {
  console.log("\n=== ERROR RECOVERY ===");
  console.log("Checking agent results for failures...");

  if (context.testResults.length === 0) {
    console.log("No test results available.");

    return {
      hasError: false,
      errorMessage: "",
      nextAction: "Continue working on the task.",
      recommendedTool: "codeAnalyzer",
    };
  }

  const latestResult =
    context.testResults[
      context.testResults.length - 1
    ];

  const resultText = latestResult.toLowerCase();

  const hasError =
    resultText.includes("failed") ||
    resultText.includes("error") ||
    resultText.includes("failure");

  if (!hasError) {
    console.log("No test failure detected.");

    return {
      hasError: false,
      errorMessage: "",
      nextAction:
        "Tests passed. Continue toward completing the task.",
      recommendedTool: "report",
    };
  }

  console.log("Test failure detected.");

  return {
    hasError: true,
    errorMessage: latestResult,
    nextAction:
      "Investigate the test failure and identify the source of the problem.",
    recommendedTool: "fileReader",
  };
}