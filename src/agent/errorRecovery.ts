import { AgentContext } from "./agentContext";

export interface RecoveryDecision {
  hasError: boolean;
  errorMessage: string;
  nextAction: string;
  recommendedTool: string;
}

interface TestRunResult {
  success: boolean;
  command: string;
  exitCode: number | null;
  stdout: string;
  stderr: string;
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

  let parsedResult: TestRunResult;

  try {
    parsedResult = JSON.parse(latestResult);
  } catch {
    return {
      hasError: true,
      errorMessage: latestResult,
      nextAction:
        "Investigate the invalid test result.",
      recommendedTool: "fileReader",
    };
  }

  if (parsedResult.success) {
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

  const failureDetails =
    `${parsedResult.stdout}\n${parsedResult.stderr}`.trim();

  return {
    hasError: true,
    errorMessage:
      failureDetails ||
      "The test command failed without output.",
    nextAction:
      "Investigate the test failure and identify the source of the problem.",
    recommendedTool: "fileReader",
  };
}