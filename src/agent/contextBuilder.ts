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

  const aiContext = `
=== AI SOFTWARE ENGINEER CONTEXT ===

TASK GOAL:
${context.taskGoal}

PROJECT PATH:
${context.projectPath}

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

=== END AGENT CONTEXT ===
`;

  console.log("Agent Context prepared successfully.");

  return aiContext.trim();
}