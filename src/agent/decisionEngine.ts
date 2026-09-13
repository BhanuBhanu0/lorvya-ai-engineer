import { AgentContext } from "./agentContext";
import { analyzeFailure } from "./errorRecovery";

export interface AIDecision {
  decision: string;

  reasoning: string;

  nextAction: string;

  tool:
    | "projectScanner"
    | "codeAnalyzer"
    | "fileReader"
    | "fileEditor"
    | "commandRunner"
    | "testRunner"
    | "report"
    | "none";

  targetFile?: string;
}

export function makeDecision(
  context: AgentContext
): AIDecision {

  const completedTools =
    new Set(context.toolHistory);

  // STEP 1: Scan project

  if (
    context.discoveredFiles.length === 0 &&
    !completedTools.has("projectScanner")
  ) {

    return {
      decision:
        "Inspect the project structure.",

      reasoning:
        "The project has not been scanned yet.",

      nextAction:
        "Scan the project and discover its files.",

      tool: "projectScanner",
    };
  }

  // STEP 2: Read a relevant file

  if (
    context.discoveredFiles.length > 0 &&
    !completedTools.has("fileReader")
  ) {

    const targetFile =
      chooseRelevantFile(context);

    return {
      decision:
        "Read a relevant project file.",

      reasoning:
        "The project structure is known, so the next step is to inspect source code.",

      nextAction:
        targetFile
          ? `Read ${targetFile}.`
          : "Read a relevant source file.",

      tool: "fileReader",

      targetFile,
    };
  }

  // STEP 3: Analyze code when requested

  if (
    context.analysisRequests.length > 0 ||
    context.userRequest
      .toLowerCase()
      .includes("analyze")
  ) {

    if (!completedTools.has("codeAnalyzer")) {

      const targetFile =
        chooseSourceFile(context);

      return {
        decision:
          "Analyze the relevant source code.",

        reasoning:
          "The user's request requires code analysis.",

        nextAction:
          targetFile
            ? `Analyze ${targetFile}.`
            : "Analyze the relevant source code.",

        tool: "codeAnalyzer",

        targetFile,
      };
    }
  }

  // STEP 4: Identify the exact failing test file

  const failureFile =
    extractFailureFile(context);

  if (
    failureFile &&
    context.currentFilePath !== failureFile
  ) {

    return {
      decision:
        "Investigate the failing test file.",

      reasoning:
        "The latest test result identifies the file that caused the failure.",

      nextAction:
        `Read ${failureFile}.`,

      tool: "fileReader",

      targetFile: failureFile,
    };
  }

  // STEP 5: Analyze the failing file after it has been read

  if (
    failureFile &&
    context.currentFilePath === failureFile &&
    !completedTools.has("codeAnalyzer")
  ) {

    return {
      decision:
        "Analyze the failing test file.",

      reasoning:
        "The failing test file has been identified and read.",

      nextAction:
        `Analyze ${failureFile}.`,

      tool: "codeAnalyzer",

      targetFile: failureFile,
    };
  }

  // STEP 6: Make required code changes

  if (
    completedTools.has("codeAnalyzer") &&
    !completedTools.has("fileEditor") &&
    context.userRequest
      .toLowerCase()
      .match(
        /(fix|change|modify|update|edit|implement|repair|correct|build)/
      )
  ) {

    const targetFile =
      failureFile ||
      chooseSourceFile(context);

    return {
      decision:
        "Make the required code changes.",

      reasoning:
        "The relevant code has been analyzed and the user's request requires a code change.",

      nextAction:
        targetFile
          ? `Edit ${targetFile}.`
          : "Apply the required code changes.",

      tool: "fileEditor",

      targetFile,
    };
  }

  // STEP 7: Handle test results with Error Recovery

  if (
    context.testResults.length > 0
  ) {

    const recovery =
      analyzeFailure(context);

    if (
      recovery.hasError
    ) {

      if (
        recovery.recommendedTool === "fileReader"
      ) {

        const recoveryFailureFile =
          extractFailureFile(context);

        if (
          recoveryFailureFile
        ) {

          return {
            decision:
              "Recover from the test failure.",

            reasoning:
              recovery.errorMessage,

            nextAction:
              recovery.nextAction,

            tool: "fileReader",

            targetFile:
              recoveryFailureFile,
          };
        }
      }

      if (
        recovery.recommendedTool === "codeAnalyzer"
      ) {

        return {
          decision:
            "Analyze the failure before continuing.",

          reasoning:
            recovery.errorMessage,

          nextAction:
            recovery.nextAction,

          tool: "codeAnalyzer",

          targetFile:
            context.currentFilePath,
        };
      }

      if (
        recovery.recommendedTool === "report"
      ) {

        return {
          decision:
            "Stop recovery and generate the final report.",

          reasoning:
            recovery.errorMessage,

          nextAction:
            recovery.nextAction,

          tool: "report",
        };
      }
    }

    const latestResult =
      context.testResults[
        context.testResults.length - 1
      ];

    const testResult =
      parseTestResult(latestResult);

    if (
      testResult
    ) {

      if (
        testResult.success
      ) {

        if (
          !completedTools.has("report")
        ) {

          return {
            decision:
              "Tests passed. Generate the final report.",

            reasoning:
              "The latest test run completed successfully.",

            nextAction:
              "Generate the final agent report.",

            tool: "report",
          };
        }

      } else {

        const testRuns =
          context.toolHistory.filter(
            (tool) =>
              tool === "testRunner"
          ).length;

        if (
          testRuns < 2
        ) {

          return {
            decision:
              "Run the tests again after the recovery attempt.",

            reasoning:
              "The previous test run failed and the agent has made a recovery attempt.",

            nextAction:
              "Run the test suite again.",

            tool: "testRunner",
          };
        }

        if (
          !completedTools.has("report")
        ) {

          return {
            decision:
              "Stop retrying and generate the final report.",

            reasoning:
              "The maximum controlled test retry count has been reached.",

            nextAction:
              "Generate the final agent report.",

            tool: "report",
          };
        }
      }
    }
  }

  // STEP 8: Run tests when no result exists

  if (
    context.discoveredFiles.length > 0 &&
    context.testResults.length === 0 &&
    !completedTools.has("testRunner")
  ) {

    return {
      decision:
        "Run the project's tests.",

      reasoning:
        "The project has been inspected and should now be verified.",

      nextAction:
        "Run the test suite.",

      tool: "testRunner",
    };
  }

  // STEP 9: Generate final report

  if (
    context.discoveredFiles.length > 0 &&
    !completedTools.has("report")
  ) {

    return {
      decision:
        "Generate the final project report.",

      reasoning:
        "The required agent work has been completed.",

      nextAction:
        "Generate the final report.",

      tool: "report",
    };
  }

  return {
    decision:
      "Finish the agent task.",

    reasoning:
      "No further tool action is required.",

    nextAction:
      "Return the final result.",

    tool: "none",
  };
}

function parseTestResult(
  result: string
): {
  success: boolean;
  command: string;
  exitCode: number | null;
  stdout: string;
  stderr: string;
} | null {

  try {

    return JSON.parse(result);

  } catch {

    return null;
  }
}

function chooseRelevantFile(
  context: AgentContext
): string | undefined {

  const files =
    context.discoveredFiles;

  const preferred =
    files.find((file) =>
      file.endsWith(
        "src/agent/agent.ts"
      )
    ) ||

    files.find((file) =>
      file.endsWith(
        "src/agent/agentLoop.ts"
      )
    ) ||

    files.find((file) =>
      file.endsWith(
        "src/agent/decisionEngine.ts"
      )
    );

  return preferred
    ? makeRelativePath(
        context.projectPath,
        preferred
      )
    : undefined;
}

function chooseSourceFile(
  context: AgentContext
): string | undefined {

  if (
    context.currentFilePath
  ) {

    return context.currentFilePath;
  }

  const files =
    context.discoveredFiles;

  const preferred =
    files.find(
      (file) =>
        file.endsWith(
          "src/agent/agent.ts"
        )
    ) ||

    files.find(
      (file) =>
        file.endsWith(
          "src/agent/agentLoop.ts"
        )
    ) ||

    files.find(
      (file) =>
        file.endsWith(
          "src/agent/decisionEngine.ts"
        )
    );

  return preferred
    ? makeRelativePath(
        context.projectPath,
        preferred
      )
    : undefined;
}

function extractFailureFile(
  context: AgentContext
): string | undefined {

  if (
    context.testResults.length === 0
  ) {

    return undefined;
  }

  const latestResult =
    context.testResults[
      context.testResults.length - 1
    ];

  const match =
    latestResult.match(
      /tests[\\/][^\s"'`]+\.test\.ts/
    );

  if (
    !match
  ) {

    return undefined;
  }

  return match[0].replace(
    /\\/g,
    "/"
  );
}

function makeRelativePath(
  projectPath: string,
  filePath: string
): string {

  const normalizedProject =
    projectPath.replace(
      /\\/g,
      "/"
    );

  const normalizedFile =
    filePath.replace(
      /\\/g,
      "/"
    );

  if (
    normalizedFile.startsWith(
      normalizedProject + "/"
    )
  ) {

    return normalizedFile.substring(
      normalizedProject.length + 1
    );
  }

  return normalizedFile;
}