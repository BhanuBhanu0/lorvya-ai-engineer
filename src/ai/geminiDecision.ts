import { AgentContext } from "../agent/agentContext";
import { AIDecision } from "../agent/decisionEngine";

export function createDecisionFromGemini(
  context: AgentContext,
  analysis: string
): AIDecision {

  console.log(
    "\n=== GEMINI DECISION PROCESSOR ==="
  );

  console.log(
    "Converting Gemini analysis into an Agent decision..."
  );

  const analysisText =
    analysis.toLowerCase().trim();

  // Give an exact FINISH action token priority over its explanation.
  const firstLine = analysis.trim().split(/\r?\n/, 1)[0].trim().toLowerCase();

  if (firstLine === "finish") {
    return {
      decision: "Finish the task.",
      reasoning: "Gemini determined that the requested task is complete.",
      nextAction: "Return the collected project results.",
      tool: "report"
    };
  }


  // =====================================================
  // 1. SCAN PROJECT
  // =====================================================

  if (
    analysisText.includes("scan_project") ||
    analysisText.includes("scan project") ||
    analysisText.includes("scan the project")
  ) {

    return {
      decision:
        "Inspect the project.",

      reasoning:
        "Gemini determined that the project structure needs to be discovered.",

      nextAction:
        "Scan the project structure.",

      tool:
        "projectScanner"
    };
  }


  // =====================================================
  // 2. INVESTIGATE FAILURE
  // =====================================================

  if (
    analysisText.includes(
      "investigate_failure"
    ) ||
    analysisText.includes(
      "investigate failure"
    ) ||
    analysisText.includes(
      "test failure"
    ) ||
    analysisText.includes(
      "test failed"
    )
  ) {

    const fileToRead =
      chooseFailureFile(context);

    return {
      decision:
        "Investigate the project failure.",

      reasoning:
        "Gemini detected a test or project failure that requires investigation.",

      nextAction:
        `Read ${fileToRead} and investigate the failure.`,

      tool:
        "fileReader",

      targetFile:
        fileToRead
    };
  }


  // =====================================================
  // 3. READ FILE
  // =====================================================

  if (
    analysisText.includes("read_file") ||
    analysisText.includes("read file") ||
    analysisText.includes("read the file") ||
    analysisText.includes("read the relevant") ||
    analysisText.includes("inspect the file") ||
    analysisText.includes("open the file")
  ) {

    const fileToRead =
      chooseRelevantFile(context);

    return {
      decision:
        "Read the relevant project file.",

      reasoning:
        `Gemini determined that more information is needed from ${fileToRead}.`,

      nextAction:
        `Read ${fileToRead}.`,

      tool:
        "fileReader",

      targetFile:
        fileToRead
    };
  }


  // =====================================================
  // 4. ANALYZE CODE
  // =====================================================

  if (
    analysisText.includes(
      "analyze_code"
    ) ||
    analysisText.includes(
      "analyze code"
    ) ||
    analysisText.includes(
      "analyze the code"
    ) ||
    analysisText.includes(
      "analyze relevant source code"
    ) ||
    analysisText.includes(
      "analyze the source"
    ) ||
    analysisText.includes(
      "code analysis"
    ) ||
    analysisText.includes(
      "source code analysis"
    ) ||
    analysisText.includes(
      "inspect the source code"
    )
  ) {

    const fileToAnalyze =
      chooseSourceFile(context);

    return {
      decision:
        "Analyze the project code.",

      reasoning:
        "Gemini determined that deeper source-code analysis is required.",

      nextAction:
        `Analyze ${fileToAnalyze}.`,

      tool:
        "codeAnalyzer",

      targetFile:
        fileToAnalyze
    };
  }


  // =====================================================
  // 5. RUN TESTS
  // =====================================================

  if (
    analysisText.includes(
      "run_tests"
    ) ||
    analysisText.includes(
      "run tests"
    ) ||
    analysisText.includes(
      "run test"
    ) ||
    analysisText.includes(
      "execute tests"
    )
  ) {

    return {
      decision:
        "Run the project tests.",

      reasoning:
        "Gemini determined that the project should be tested before continuing.",

      nextAction:
        "Run the project's test suite.",

      tool:
        "testRunner"
    };
  }


  // =====================================================
  // 6. RUN COMMAND
  // =====================================================

  if (
    analysisText.includes(
      "run_command"
    ) ||
    analysisText.includes(
      "run command"
    ) ||
    analysisText.includes(
      "execute the command"
    ) ||
    analysisText.includes(
      "execute command"
    )
  ) {

    return {
      decision:
        "Run a project command.",

      reasoning:
        "Gemini determined that command execution is required.",

      nextAction:
        "Execute the required project command.",

      tool:
        "commandRunner"
    };
  }


  // =====================================================
  // 7. GENERATE REPORT
  // =====================================================

  if (
    analysisText.includes(
      "generate_report"
    ) ||
    analysisText.includes(
      "generate report"
    ) ||
    analysisText.includes(
      "create a report"
    ) ||
    analysisText.includes(
      "project report"
    ) ||
    analysisText.includes(
      "summarize the project"
    )
  ) {

    return {
      decision:
        "Generate the project report.",

      reasoning:
        "Gemini determined that enough project information has been collected.",

      nextAction:
        "Generate the final project report.",

      tool:
        "report"
    };
  }


  // =====================================================
  // 8. FINISH
  // =====================================================

  if (
    analysisText.includes(
      "finish"
    ) ||
    analysisText.includes(
      "task is completely finished"
    )
  ) {

    return {
      decision:
        "Finish the task.",

      reasoning:
        "Gemini determined that the requested task is complete.",

      nextAction:
        "Return the collected project results.",

      tool:
        "report"
    };
  }


  // =====================================================
  // 9. INITIAL FALLBACK
  // =====================================================

  if (
    context.discoveredFiles.length === 0
  ) {

    return {
      decision:
        "Inspect the project.",

      reasoning:
        "No project files have been discovered yet.",

      nextAction:
        "Scan the project structure.",

      tool:
        "projectScanner"
    };
  }


  // =====================================================
  // 10. TEST FAILURE FALLBACK
  // =====================================================

  if (
    context.testResults.length > 0
  ) {

    const latestResult =
      context.testResults[
        context.testResults.length - 1
      ].toLowerCase();

    if (
      latestResult.includes("failed") ||
      latestResult.includes("error") ||
      latestResult.includes("failure")
    ) {

      const failureFile =
        chooseFailureFile(context);

      return {
        decision:
          "Investigate the latest failure.",

        reasoning:
          "The latest test or command result contains an error or failure.",

        nextAction:
          `Read ${failureFile} and investigate the failure.`,

        tool:
          "fileReader",

        targetFile:
          failureFile
      };
    }
  }


  // =====================================================
  // 11. SAFE FINAL FALLBACK
  // =====================================================

  const fileToRead =
    chooseRelevantFile(context);

  return {
    decision:
      "Read the project files.",

    reasoning:
      `Gemini did not provide a recognized action, so the agent will inspect ${fileToRead}.`,

    nextAction:
      `Read ${fileToRead}.`,

    tool:
      "fileReader",

    targetFile:
      fileToRead
  };
}


// =======================================================
// CHOOSE CONFIGURATION FILE
// =======================================================

function chooseRelevantFile(
  context: AgentContext
): string {

  const preferredFiles = [
    "package.json",
    "README.md",
    "tsconfig.json"
  ];

  for (
    const preferred of preferredFiles
  ) {

    const match =
      context.discoveredFiles.find(
        (file) =>
          file.endsWith(
            `\\${preferred}`
          ) ||
          file.endsWith(
            `/${preferred}`
          ) ||
          file === preferred
      );

    if (match) {

      /*
       * Return a project-relative path.
       * This prevents accidental duplication
       * of the project path on Windows.
       */
      return preferred;
    }
  }

  return "package.json";
}


// =======================================================
// CHOOSE FAILURE FILE
// =======================================================

function chooseFailureFile(
  context: AgentContext
): string {

  /*
   * If a file was already being analyzed,
   * investigate that file first.
   */
  if (
    context.currentFilePath
  ) {

    return makeRelativePath(
      context.currentFilePath,
      context.projectPath
    );
  }


  /*
   * Prefer the agent's main files when
   * investigating failures.
   */
  const preferredFiles = [
    "src/agent/agent.ts",
    "src/agent/agentLoop.ts",
    "src/agent/decisionEngine.ts",
    "src/agent/toolExecutor.ts",
    "src/tools/testRunner.ts"
  ];

  for (
    const preferred of preferredFiles
  ) {

    const match =
      context.discoveredFiles.find(
        (file) =>
          file.endsWith(
            preferred.replace(
              /\//g,
              "\\"
            )
          ) ||
          file.endsWith(preferred)
      );

    if (match) {

      return preferred;
    }
  }

  return chooseRelevantFile(
    context
  );
}


// =======================================================
// CHOOSE SOURCE CODE FILE
// =======================================================

function chooseSourceFile(
  context: AgentContext
): string {

  const preferredSourceFiles = [
    "src/agent/agent.ts",
    "src/agent/agentLoop.ts",
    "src/agent/decisionEngine.ts",
    "src/agent/toolExecutor.ts",
    "src/tools/codeAnalyzer.ts",
    "src/tools/testRunner.ts",
    "src/ai/gemini.ts",
    "src/ai/geminiAnalyzer.ts",
    "src/ai/geminiDecision.ts"
  ];

  for (
    const preferred of preferredSourceFiles
  ) {

    const match =
      context.discoveredFiles.find(
        (file) =>
          file.endsWith(
            preferred.replace(
              /\//g,
              "\\"
            )
          ) ||
          file.endsWith(preferred)
      );

    if (match) {

      return preferred;
    }
  }


  /*
   * Find any TypeScript source file.
   */
  const sourceFile =
    context.discoveredFiles.find(
      (file) =>
        file.endsWith(".ts") &&
        !file.includes("tests") &&
        !file.includes("node_modules") &&
        !file.includes("dist")
    );

  if (sourceFile) {

    return makeRelativePath(
      sourceFile,
      context.projectPath
    );
  }


  return "src/agent/agent.ts";
}


// =======================================================
// CONVERT ABSOLUTE PATH TO RELATIVE PATH
// =======================================================

function makeRelativePath(
  filePath: string,
  projectPath: string
): string {

  const normalizedFile =
    filePath
      .replace(/\//g, "\\")
      .replace(/\\+$/, "");

  const normalizedProject =
    projectPath
      .replace(/\//g, "\\")
      .replace(/\\+$/, "");


  if (
    normalizedFile
      .toLowerCase()
      .startsWith(
        `${normalizedProject.toLowerCase()}\\`
      )
  ) {

    return normalizedFile.slice(
      normalizedProject.length + 1
    );
  }

  return filePath;
}