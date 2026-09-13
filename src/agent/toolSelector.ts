import { AgentContext } from "./agentContext";

export type SelectedTool =
  | "projectScanner"
  | "codeAnalyzer"
  | "fileReader"
  | "fileEditor"
  | "commandRunner"
  | "report"
  | "none";

export function selectToolForStep(
  context: AgentContext
): SelectedTool {
  const request =
    context.userRequest.toLowerCase();

  const completedTools =
    new Set(context.toolHistory);

  // =========================================================
  // 1. PROJECT DISCOVERY
  // =========================================================

  if (
    context.discoveredFiles.length === 0 &&
    !completedTools.has("projectScanner")
  ) {
    return "projectScanner";
  }

  // =========================================================
  // 2. REPORT REQUEST
  // =========================================================

  if (
    request.includes("report") ||
    request.includes("summary") ||
    request.includes("summarize") ||
    request.includes("structure") ||
    request.includes("what files") ||
    request.includes("files are in")
  ) {
    if (
      !completedTools.has("report")
    ) {
      return "report";
    }
  }

  // =========================================================
  // 3. CODE ANALYSIS
  // =========================================================

  if (
    request.includes("analyze") ||
    request.includes("analysis") ||
    request.includes("review code") ||
    request.includes("code quality") ||
    request.includes("find bugs") ||
    request.includes("bug") ||
    request.includes("improve code")
  ) {
    if (
      !completedTools.has("codeAnalyzer")
    ) {
      return "codeAnalyzer";
    }
  }

  // =========================================================
  // 4. FILE READING
  // =========================================================

  if (
    request.includes("read file") ||
    request.includes("inspect file") ||
    request.includes("open file") ||
    request.includes("find file")
  ) {
    if (
      !completedTools.has("fileReader")
    ) {
      return "fileReader";
    }
  }

  // =========================================================
  // 5. TEST / COMMAND EXECUTION
  // =========================================================

  if (
    request.includes("run test") ||
    request.includes("run tests") ||
    request.includes("test the project") ||
    request.includes("run command") ||
    request.includes("execute command")
  ) {
    if (
      !completedTools.has("commandRunner")
    ) {
      return "commandRunner";
    }
  }

  // =========================================================
  // 6. FILE EDITING
  // =========================================================

  if (
    request.includes("write file") ||
    request.includes("create file") ||
    request.includes("edit file") ||
    request.includes("modify file") ||
    request.includes("change the code")
  ) {
    if (
      !completedTools.has("fileEditor")
    ) {
      return "fileEditor";
    }
  }

  // =========================================================
  // 7. ANALYSIS FALLBACK
  // =========================================================

  if (
    context.analysisRequests.length > 0 &&
    !completedTools.has("codeAnalyzer")
  ) {
    return "codeAnalyzer";
  }

  // =========================================================
  // 8. NO MORE TOOLS
  // =========================================================

  return "none";
}
