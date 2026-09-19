import { AgentContext } from "./agentContext";

export function buildAgentContext(
  context: AgentContext
): string {
  console.log("\n=== CONTEXT BUILDER ===");
  console.log("Preparing Agent Context for AI models...");

  const discoveredFiles =
    context.discoveredFiles.length > 0
      ? context.discoveredFiles.join("\n")
      : "No project files discovered yet.";

  const currentFile =
    context.currentFilePath ||
    "No current file selected.";

  const currentFileContent =
    context.currentFileContent ||
    "No file content available.";

  const analysisRequests =
    context.analysisRequests.length > 0
      ? context.analysisRequests.join("\n")
      : "No analysis requests created yet.";

  const changesMade =
    context.changesMade.length > 0
      ? context.changesMade.join("\n")
      : "No changes made yet.";

  const testResults =
    context.testResults.length > 0
      ? context.testResults.join("\n")
      : "No test results available yet.";

  const selectedTools =
    context.selectedTools.length > 0
      ? context.selectedTools.join(", ")
      : "No tools selected yet.";

  const toolHistory =
    context.toolHistory.length > 0
      ? context.toolHistory.join(", ")
      : "No tool history yet.";

  const observations =
    context.observations.length > 0
      ? context.observations.join("\n")
      : "No observations recorded yet.";

  const decisionsMade =
    context.decisionsMade.length > 0
      ? context.decisionsMade.join("\n")
      : "No decisions recorded yet.";

  const knownIssues =
    context.knownIssues.length > 0
      ? context.knownIssues.join("\n")
      : "No known issues recorded yet.";

  const completedPlanSteps =
    context.completedPlanSteps.length > 0
      ? context.completedPlanSteps.join(", ")
      : "None";

  const aiContext = `
=== AI SOFTWARE ENGINEER CONTEXT ===

TASK GOAL:
${context.taskGoal}

PROJECT PATH:
${context.projectPath}

CURRENT PLAN STEP:
${context.currentPlanStep}

COMPLETED PLAN STEPS:
${completedPlanSteps}

DISCOVERED FILES:
${discoveredFiles}

CURRENT FILE:
${currentFile}

CURRENT FILE CONTENT:
${currentFileContent}

ANALYSIS REQUESTS:
${analysisRequests}

CHANGES MADE:
${changesMade}

TEST RESULTS:
${testResults}

TOOLS USED:
${selectedTools}

TOOL HISTORY:
${toolHistory}

OBSERVATIONS:
${observations}

DECISIONS MADE:
${decisionsMade}

KNOWN ISSUES:
${knownIssues}

=== END AGENT CONTEXT ===
`;

  console.log("Agent Context prepared successfully.");

  return aiContext.trim();
}