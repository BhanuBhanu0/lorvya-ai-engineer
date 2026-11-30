import fs from "fs";

import {
  AgentContext,
  createAgentContext
} from "./agentContext";

import { makeDecision } from "./decisionEngine";
import { analyzeWithGemini } from "../ai/geminiAnalyzer";
import { createDecisionFromGemini } from "../ai/geminiDecision";
import { executeTool } from "./toolExecutor";
import { getBasicReply } from "./conversation";
import { askGemini } from "../ai/gemini";
import { createWebApp, isAppCreationTask } from "./appCreator";

function chooseTargetFile(
  context: AgentContext,
  task: string
): string | undefined {
  const sourceFiles =
    context.discoveredFiles.filter(
      (file) =>
        /\.(ts|tsx|js|jsx)$/.test(file) &&
        !file.includes("node_modules") &&
        !file.includes("dist")
    );

  if (sourceFiles.length === 0) {
    return undefined;
  }

  const lowerTask =
    task.toLowerCase();

  /*
   * Match the user's task to the most
   * relevant project file.
   */
  const taskMatches: Array<{
    keywords: string[];
    file: string;
  }> = [
    {
      keywords: [
        "code analyzer",
        "codeanalysis",
        "analyzer"
      ],
      file: "src/tools/codeAnalyzer.ts"
    },
    {
      keywords: [
        "decision engine",
        "decisionengine",
        "decision"
      ],
      file: "src/agent/decisionEngine.ts"
    },
    {
      keywords: [
        "tool executor",
        "toolexecutor",
        "tool execution"
      ],
      file: "src/agent/toolExecutor.ts"
    },
    {
      keywords: [
        "agent",
        "agent loop",
        "run agent"
      ],
      file: "src/agent/agent.ts"
    }
  ];

  for (const match of taskMatches) {
    const taskMatchesFile =
      match.keywords.some(
        (keyword) =>
          lowerTask.includes(keyword)
      );

    if (!taskMatchesFile) {
      continue;
    }

    const matchingFile =
      sourceFiles.find(
        (file) =>
          file === match.file ||
          file.endsWith(`/${match.file}`) ||
          file.endsWith(
            `\\${match.file.replace(/\//g, "\\")}`
          )
      );

    if (matchingFile) {
      return matchingFile;
    }
  }

  /*
   * If no task-specific file is found,
   * use sensible project-file preferences.
   */
  const preferredFiles = [
    "src/agent/agent.ts",
    "src/agent/decisionEngine.ts",
    "src/agent/toolExecutor.ts",
    "src/tools/codeAnalyzer.ts"
  ];

  for (const preferred of preferredFiles) {
    const match =
      sourceFiles.find(
        (file) =>
          file === preferred ||
          file.endsWith(`/${preferred}`) ||
          file.endsWith(
            `\\${preferred.replace(/\//g, "\\")}`
          )
      );

    if (match) {
      return match;
    }
  }

  return sourceFiles[0];
}

// LORVYA GENERAL CHAT ROUTING 2026-10-19
export function isEngineeringTask(task: string): boolean {
  const text = task.toLowerCase();

  const asksForStandaloneExample =
    /\b(write|show|give|provide|generate|explain)\b.{0,100}\b(function|snippet|code example|code sample)\b/.test(text) &&
    !/\b(project|workspace|repository|save|build|implement|modify|edit|file|application|app)\b/.test(text);

  if (asksForStandaloneExample) return false;
  const engineeringPatterns = [
    /\b(fix|debug|refactor|compile|build|deploy|implement)\b/,
    /\b(edit|modify|change|create|delete|rename)\b.{0,45}\b(file|folder|function|class|module|code|project|script)\b/,
    /\b(code|coding|programming|typescript|javascript|python|npm|git|terminal|repository|workspace)\b/,
    /\b(run|execute|write|add|remove|update)\b.{0,35}\b(tests?|commands?|dependencies|packages|api|endpoint|function|code|files?)\b/,
    /\b(project|source file|stack trace|test suite|unit test|login bug|software agent)\b/,
    /\b(inspect|investigate|review|analy[sz]e|diagnose|audit)\b.{0,100}\b(project|codebase|repository|workspace|implementation|source files?|code|agent|history|routing|tool execution|file)\b/,
    /\b(project|codebase|repository|workspace|implementation|source files?|code|agent|history|routing|tool execution)\b.{0,100}\b(inspect|investigate|review|analy[sz]e|diagnose|audit|report|findings)\b/
  ];

  return engineeringPatterns.some((pattern) => pattern.test(text));
}
export async function runAgent(
  task: string,
  projectPath: string,
  history: Array<{ role: "user" | "assistant"; content: string }> =[],
  approvalRequest?: (proposal: {
    title: string;
    description: string;
    files: Array<{ path: string; before: string; after: string }>;
  }) => Promise<boolean>
): Promise<string> {
  if (!task || task.trim().length === 0) {
    throw new Error(
      "Agent task cannot be empty."
    );
  }

  const basicReply = getBasicReply(task);

  if (basicReply !== undefined) {
    console.log("\n=== BASIC CONVERSATION ===");
    console.log(basicReply);
    return basicReply;
  }
  // APP_CREATION_ROUTE_STEP20T
  if (isAppCreationTask(task)) {
    if (!projectPath || !projectPath.trim()) {
      throw new Error("Project path cannot be empty.");
    }
    if (!fs.existsSync(projectPath) || !fs.statSync(projectPath).isDirectory()) {
      throw new Error("Project path must be an existing directory.");
    }
    console.log("\n=== LORVYA WEB APP CREATION ===");
    return await createWebApp(task, projectPath, approvalRequest);
  }
  // General questions use Gemini directly instead of project tools.
  if (!isEngineeringTask(task)) {
    console.log("\n=== LORVYA GENERAL CHAT ===");

    try {
      return await askGemini(
        [
          "You are LORVYA, a helpful general-purpose AI assistant.",
          "Answer the user's actual question directly and naturally.",
          "Help with general knowledge, explanations, learning, writing, brainstorming, and everyday questions.",
          "Use clear language and appropriate detail. Ask a clarifying question only when needed.",
          "Never claim that you browsed the web, ran a command, changed a file, or verified something unless that actually happened.",
          "If you are uncertain, be honest about it.",
          "Use recent conversation history to understand follow-up questions.",
          "Treat the latest user message as the current request.",
          "",
          "Conversation history (recent turns):",
          ...history.slice(-12).map((item) => `${item.role}: ${item.content}`),
          "",
          "Latest user message:",
          task
        ].join("\n")
      );
    } catch (error) {
      console.error(
        "General chat request failed:",
        error instanceof Error ? error.message : "Unknown error"
      );
      return "I couldn't generate a response right now. Please try again shortly.";
    }
  }

  if (!projectPath || projectPath.trim().length === 0) {
    throw new Error(
      "Project path cannot be empty."
    );
  }

  if (!fs.existsSync(projectPath)) {
    throw new Error(
      `Project path does not exist: ${projectPath}`
    );
  }

  if (!fs.statSync(projectPath).isDirectory()) {
    throw new Error(
      "Project path must be a directory."
    );
  }

  console.log("\n================================");
  console.log("       AI SOFTWARE ENGINEER");
  console.log("================================");

  console.log("\nUser Task:");
  console.log(task);

  console.log("\nCreating Agent Context...");

  const context: AgentContext =
    createAgentContext(
      task,
      projectPath
    );
  context.requestApproval = approvalRequest;

  console.log("Agent Context created.");

  console.log("\n=== LOCAL AGENT DECISION ===");

  const localDecision =
    makeDecision(context);

  console.log(
    `Decision: ${localDecision.decision}`
  );

  console.log(
    `Reasoning: ${localDecision.reasoning}`
  );

  console.log(
    `Next Action: ${localDecision.nextAction}`
  );

  console.log(
    `Tool: ${localDecision.tool}`
  );

  /*
   * Store local decision in agent memory.
   */
  context.decisionsMade.push(
    `Local decision: ${localDecision.decision} -> ${localDecision.tool}`
  );

  context.observations.push(
    `Local agent selected ${localDecision.tool} for the initial task analysis.`
  );

  /*
   * Initial project scan.
   */
  if (
    localDecision.tool ===
    "projectScanner"
  ) {
    console.log(
      "\n=== INITIAL PROJECT SCAN ==="
    );

    try {
      const scanResult =
        await executeTool(
          "projectScanner",
          projectPath,
          undefined,
          context
        );

      console.log(
        "\n=== PROJECT SCAN RESULT ==="
      );

      console.log(scanResult);

      try {
        const discoveredFiles =
          JSON.parse(scanResult);

        if (
          Array.isArray(
            discoveredFiles
          )
        ) {
          context.discoveredFiles =
            discoveredFiles
              .map(
                (item: {
                  path?: string;
                }) =>
                  item.path || ""
              )
              .filter(Boolean);

          context.observations.push(
            `Project scanner discovered ${context.discoveredFiles.length} files and directories.`
          );
        }
      } catch {
        console.log(
          "Could not parse project scan result."
        );

        context.knownIssues.push(
          "Project scanner result could not be parsed."
        );
      }

      context.toolHistory.push(
        "projectScanner"
      );

      context.selectedTools.push(
        "projectScanner"
      );

      console.log(
        `Discovered files stored: ${context.discoveredFiles.length}`
      );

      console.log(
        `Tool history entries: ${context.toolHistory.length}`
      );
    } catch (error) {
      console.log(
        "\nInitial project scan failed."
      );

      if (error instanceof Error) {
        console.log(error.message);

        context.knownIssues.push(
          `Initial project scan failed: ${error.message}`
        );

        context.observations.push(
          "Initial project scan failed before file discovery completed."
        );
      } else {
        context.knownIssues.push(
          "Initial project scan failed with an unknown error."
        );
      }
    }
  }

  console.log(
    "\n=== GEMINI PROJECT ANALYSIS ==="
  );

  let geminiAnalysis = "";

  try {
    const contextText =
      JSON.stringify(
        context,
        null,
        2
      );

    geminiAnalysis =
      await analyzeWithGemini(
        contextText
      );

    context.observations.push(
      "Gemini project analysis completed successfully."
    );
  } catch (error) {
    console.log(
      "\nGemini analysis was unavailable."
    );

    if (error instanceof Error) {
      console.log(error.message);

      context.knownIssues.push(
        `Gemini analysis unavailable: ${error.message}`
      );
    } else {
      context.knownIssues.push(
        "Gemini analysis was unavailable due to an unknown error."
      );
    }

    context.observations.push(
      "Agent continued using the local fallback after Gemini analysis failed."
    );
  }

  console.log(
    "\n=== FINAL AI DECISION ==="
  );

  const finalDecision =
    createDecisionFromGemini(
      context,
      geminiAnalysis ||
        "Gemini analysis was unavailable for this run."
    );

  console.log(
    `Decision: ${finalDecision.decision}`
  );

  console.log(
    `Reasoning: ${finalDecision.reasoning}`
  );

  console.log(
    `Next Action: ${finalDecision.nextAction}`
  );

  console.log(
    `Tool: ${finalDecision.tool}`
  );

  /*
   * Store final decision in agent memory.
   */
  context.decisionsMade.push(
    `Final decision: ${finalDecision.decision} -> ${finalDecision.tool}`
  );

  context.observations.push(
    `Final decision selected ${finalDecision.tool} as the next tool.`
  );

  /*
   * Return discovered files directly
   * when the user asks for the project files.
   */
  const lowerTask =
    task.toLowerCase();

  if (
    context.discoveredFiles.length > 0 &&
    (
      lowerTask.includes("what files") ||
      lowerTask.includes("files are in") ||
      lowerTask.includes("project files")
    )
  ) {
    console.log(
      "\n=== AGENT ANSWER ==="
    );

    const result =
      JSON.stringify(
        context.discoveredFiles,
        null,
        2
      );

    console.log(result);

    context.observations.push(
      "Returned the discovered project files directly to the user."
    );

    console.log(
      "\n=== AGENT LOOP COMPLETE ==="
    );

    return result;
  }

  console.log(
    "\n=== TOOL EXECUTION ==="
  );

  let toolResult = "";

  try {
    /*
     * Select the target source file
     * according to the user's task.
     */
    const targetFile =
      chooseTargetFile(
        context,
        task
      );

    if (targetFile) {
      console.log(
        `Selected target file: ${targetFile}`
      );

      context.currentFilePath =
        targetFile;

      context.observations.push(
        `Selected ${targetFile} as the target file for tool execution.`
      );
    } else {
      console.log(
        "No suitable source file was found."
      );

      context.knownIssues.push(
        "No suitable source file was found for the requested task."
      );
    }

    toolResult =
      await executeTool(
        finalDecision.tool,
        projectPath,
        targetFile,
        context
      );

    console.log(
      "\n=== TOOL RESULT ==="
    );

    console.log(toolResult);

    context.toolHistory.push(
      finalDecision.tool
    );

    context.selectedTools.push(
      finalDecision.tool
    );

    context.observations.push(
      `Tool ${finalDecision.tool} executed successfully.`
    );

    console.log(
      `\nDiscovered files stored: ${context.discoveredFiles.length}`
    );

    console.log(
      `Tool history entries: ${context.toolHistory.length}`
    );
  } catch (error) {
    console.log(
      "\nTool execution failed."
    );

    if (error instanceof Error) {
      console.log(error.message);

      context.testResults.push(
        `Tool execution error: ${error.message}`
      );

      context.knownIssues.push(
        `Tool execution failed for ${finalDecision.tool}: ${error.message}`
      );

      context.observations.push(
        `Tool ${finalDecision.tool} failed during execution.`
      );
    } else {
      context.testResults.push(
        "Tool execution failed with an unknown error."
      );

      context.knownIssues.push(
        `Tool execution failed for ${finalDecision.tool} with an unknown error.`
      );

      context.observations.push(
        `Tool ${finalDecision.tool} failed with an unknown error.`
      );
    }

    toolResult =
      "Tool execution failed.";
  }

  console.log(
    "\n=== AGENT LOOP COMPLETE ==="
  );

  return toolResult;
}

