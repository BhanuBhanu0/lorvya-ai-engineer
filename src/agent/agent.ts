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
        }
      } catch {
        console.log(
          "Could not parse project scan result."
        );
      }

      context.toolHistory.push(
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
  } catch (error) {
    console.log(
      "\nGemini analysis was unavailable."
    );

    if (error instanceof Error) {
      console.log(error.message);
    }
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
    } else {
      console.log(
        "No suitable source file was found."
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
    }

    toolResult =
      "Tool execution failed.";
  }

  console.log(
    "\n=== AGENT LOOP COMPLETE ==="
  );

  return toolResult;
}