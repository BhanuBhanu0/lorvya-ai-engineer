import fs from "fs";

import {
  AgentContext,
  createAgentContext
} from "./agentContext";

import { makeDecision } from "./decisionEngine";
import { analyzeWithGemini } from "../ai/geminiAnalyzer";
import { createDecisionFromGemini } from "../ai/geminiDecision";
import { executeTool } from "./toolExecutor";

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

export async function runAgent(
  task: string,
  projectPath: string
): Promise<string> {
  if (!task || task.trim().length === 0) {
    throw new Error(
      "Agent task cannot be empty."
    );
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