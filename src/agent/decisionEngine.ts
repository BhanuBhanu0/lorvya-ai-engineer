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

  const memorySignal =
    getMemorySignal(context);

  // =====================================================
  // PLAN-AWARE EXECUTION
  // =====================================================

  const planStep =
    getCurrentPlanStep(context);

  // =====================================================

  // READ-ONLY REQUEST SAFEGUARD
  // Once inspection and analysis have run, do not enter editing or recovery-edit paths.
  if (
    isExplicitReadOnlyRequest(context.userRequest) &&
    completedTools.has("projectScanner") &&
    completedTools.has("codeAnalyzer") &&
    !completedTools.has("fileEditor")
  ) {
    return {
      decision: "Report read-only analysis findings.",
      reasoning:
        "The request explicitly prohibits modifications. Inspection and analysis are complete, so no editing tool will be selected.",
      nextAction: "Generate the final report without modifying files.",
      tool: "report",
    };
  }
  // RECOVERY HAS PRIORITY
  // =====================================================

  const failureFile =
    extractFailureFile(context);

  if (
    context.testResults.length > 0
  ) {

    const recovery =
      analyzeFailure(context);

    if (
      recovery.hasError
    ) {

      // =================================================
      // RECOVERY VERIFICATION
      // =================================================

      if (
        context.toolHistory.at(-1) === "fileEditor" &&
        Boolean(context.currentFileContent)
      ) {

        return {
          decision:
            "Verify the recovery code change.",

          reasoning:
            combineReasoning(
              "A recovery code change was just applied. Run the tests again to verify the fix.",
              memorySignal
            ),

          nextAction:
            "Run the test suite again.",

          tool: "testRunner",

          targetFile:
            context.currentFilePath,
        };
      }

      // =================================================
      // STEP 23: RECOVERY CODE FIX
      // =================================================

      if (
        recovery.recommendedTool === "fileReader" &&
        completedTools.has("fileReader") &&
        completedTools.has("codeAnalyzer") &&
        !completedTools.has("fileEditor")
      ) {

        const recoveryFailureFile =
          extractFailureFile(context) ||
          context.currentFilePath;

        if (
          recoveryFailureFile
        ) {

          return {
            decision:
              "Apply the recovery fix identified during failure investigation.",

            reasoning:
              combineReasoning(
                recovery.errorMessage,
                memorySignal
              ),

            nextAction:
              `Edit ${recoveryFailureFile} to apply the recovery fix.`,

            tool: "fileEditor",

            targetFile:
              recoveryFailureFile,
          };
        }
      }

      if (
        recovery.recommendedTool === "fileReader"
      ) {

        const recoveryFailureFile =
          failureFile ||
          context.currentFilePath;

        if (
          recoveryFailureFile
        ) {

          return {
            decision:
              "Recover from the test failure.",

            reasoning:
              combineReasoning(
                recovery.errorMessage,
                memorySignal
              ),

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
            combineReasoning(
              recovery.errorMessage,
              memorySignal
            ),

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
            combineReasoning(
              recovery.errorMessage,
              memorySignal
            ),

          nextAction:
            recovery.nextAction,

          tool: "report",
        };
      }
    }
  }

  // =====================================================
  // PLAN STEP 1: INSPECT PROJECT
  // =====================================================

  if (
    planStep === 1 &&
    context.discoveredFiles.length === 0 &&
    !completedTools.has("projectScanner")
  ) {

    return {
      decision:
        "Inspect the project structure.",

      reasoning:
        combineReasoning(
          "The current plan requires the project structure to be inspected first.",
          memorySignal
        ),

      nextAction:
        "Scan the project and discover its files.",

      tool: "projectScanner",
    };
  }

  // =====================================================
  // STEP 1 FALLBACK
  // =====================================================

  if (
    context.discoveredFiles.length === 0 &&
    !completedTools.has("projectScanner")
  ) {

    return {
      decision:
        "Inspect the project structure.",

      reasoning:
        combineReasoning(
          "The project has not been scanned yet.",
          memorySignal
        ),

      nextAction:
        "Scan the project and discover its files.",

      tool: "projectScanner",
    };
  }

  // =====================================================
  // PLAN STEP 2: READ RELEVANT FILE
  // =====================================================

  if (
    planStep === 2 &&
    context.discoveredFiles.length > 0 &&
    !completedTools.has("fileReader")
  ) {

    const targetFile =
      chooseRelevantFile(context);

    return {
      decision:
        "Read a relevant project file.",

      reasoning:
        combineReasoning(
          "The current plan requires the relevant source files to be inspected.",
          memorySignal
        ),

      nextAction:
        targetFile
          ? `Read ${targetFile}.`
          : "Read a relevant source file.",

      tool: "fileReader",

      targetFile,
    };
  }

  // =====================================================
  // STEP 2 FALLBACK
  // =====================================================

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
        combineReasoning(
          "The project structure is known, so the next step is to inspect source code.",
          memorySignal
        ),

      nextAction:
        targetFile
          ? `Read ${targetFile}.`
          : "Read a relevant source file.",

      tool: "fileReader",

      targetFile,
    };
  }

  // =====================================================
  // PLAN STEP 3: ANALYZE CODE
  // =====================================================

  if (
    planStep === 3 &&
    !completedTools.has("codeAnalyzer")
  ) {

    const targetFile =
      failureFile ||
      chooseSourceFile(context);

    return {
      decision:
        "Analyze the relevant source code.",

      reasoning:
        combineReasoning(
          "The current plan requires the relevant code to be analyzed.",
          memorySignal
        ),

      nextAction:
        targetFile
          ? `Analyze ${targetFile}.`
          : "Analyze the relevant source code.",

      tool: "codeAnalyzer",

      targetFile,
    };
  }

  // =====================================================
  // STEP 3 FALLBACK
  // =====================================================

  if (
    context.analysisRequests.length > 0 ||
    context.userRequest
      .toLowerCase()
      .includes("analyze")
  ) {

    if (
      !completedTools.has("codeAnalyzer")
    ) {

      const targetFile =
        chooseSourceFile(context);

      return {
        decision:
          "Analyze the relevant source code.",

        reasoning:
          combineReasoning(
            "The user's request requires code analysis.",
            memorySignal
          ),

        nextAction:
          targetFile
            ? `Analyze ${targetFile}.`
            : "Analyze the relevant source code.",

        tool: "codeAnalyzer",

        targetFile,
      };
    }
  }

  // =====================================================
  // PLAN STEP 4: MAKE CODE CHANGES
  // =====================================================

  if (
    planStep === 4 &&
    completedTools.has("codeAnalyzer") &&
    !completedTools.has("fileEditor")
  ) {

    const targetFile =
      failureFile ||
      chooseSourceFile(context);

    return {
      decision:
        "Make the required code changes.",

      reasoning:
        combineReasoning(
          "The current plan requires the analyzed code to be modified.",
          memorySignal
        ),

      nextAction:
        targetFile
          ? `Edit ${targetFile}.`
          : "Apply the required code changes.",

      tool: "fileEditor",

      targetFile,
    };
  }

  // =====================================================
  // STEP 4 FALLBACK
  // =====================================================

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
        combineReasoning(
          "The relevant code has been analyzed and the user's request requires a code change.",
          memorySignal
        ),

      nextAction:
        targetFile
          ? `Edit ${targetFile}.`
          : "Apply the required code changes.",

      tool: "fileEditor",

      targetFile,
    };
  }

  // =====================================================
  // PLAN STEP 5: RUN TESTS
  // =====================================================

  if (
    planStep === 5 &&
    context.testResults.length === 0 &&
    !completedTools.has("testRunner")
  ) {

    return {
      decision:
        "Run the project's tests.",

      reasoning:
        combineReasoning(
          "The current plan requires the project changes to be verified.",
          memorySignal
        ),

      nextAction:
        "Run the test suite.",

      tool: "testRunner",
    };
  }

  // =====================================================
  // TEST RESULTS
  // =====================================================

  if (
    context.testResults.length > 0
  ) {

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
              combineReasoning(
                "The latest test run completed successfully.",
                memorySignal
              ),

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
          testRuns > 0 &&
          testRuns < 2
        ) {

          return {
            decision:
              "Run the tests again after the recovery attempt.",

            reasoning:
              combineReasoning(
                "The previous test run failed and the agent has made a recovery attempt.",
                memorySignal
              ),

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
              combineReasoning(
                "The maximum controlled test retry count has been reached.",
                memorySignal
              ),

            nextAction:
              "Generate the final agent report.",

            tool: "report",
          };
        }
      }
    }
  }

  // =====================================================
  // PLAN STEP 5 FALLBACK
  // =====================================================

  if (
    context.discoveredFiles.length > 0 &&
    context.testResults.length === 0 &&
    !completedTools.has("testRunner")
  ) {

    return {
      decision:
        "Run the project's tests.",

      reasoning:
        combineReasoning(
          "The project has been inspected and should now be verified.",
          memorySignal
        ),

      nextAction:
        "Run the test suite.",

      tool: "testRunner",
    };
  }

  // =====================================================
  // PLAN STEP 6: FINAL REPORT
  // =====================================================

  if (
    planStep === 6 &&
    context.discoveredFiles.length > 0 &&
    !completedTools.has("report")
  ) {

    return {
      decision:
        "Generate the final project report.",

      reasoning:
        combineReasoning(
          "The current plan has reached its final reporting stage.",
          memorySignal
        ),

      nextAction:
        "Generate the final report.",

      tool: "report",
    };
  }

  // =====================================================
  // FINAL REPORT FALLBACK
  // =====================================================

  if (
    context.discoveredFiles.length > 0 &&
    !completedTools.has("report")
  ) {

    return {
      decision:
        "Generate the final project report.",

      reasoning:
        combineReasoning(
          "The required agent work has been completed.",
          memorySignal
        ),

      nextAction:
        "Generate the final report.",

      tool: "report",
    };
  }

  // =====================================================
  // FINISH
  // =====================================================

  return {
    decision:
      "Finish the agent task.",

    reasoning:
      combineReasoning(
        "No further tool action is required.",
        memorySignal
      ),

    nextAction:
      "Return the final result.",

    tool: "none",
  };
}

// =======================================================
// AGENT MEMORY
// =======================================================

function getMemorySignal(
  context: AgentContext
): string {

  const signals: string[] = [];

  if (
    context.observations.length > 0
  ) {

    const latestObservation =
      context.observations[
        context.observations.length - 1
      ];

    signals.push(
      `Latest observation: ${latestObservation}`
    );
  }

  if (
    context.decisionsMade.length > 0
  ) {

    const latestDecision =
      context.decisionsMade[
        context.decisionsMade.length - 1
      ];

    signals.push(
      `Previous decision: ${latestDecision}`
    );
  }

  if (
    context.knownIssues.length > 0
  ) {

    const latestIssue =
      context.knownIssues[
        context.knownIssues.length - 1
      ];

    signals.push(
      `Known issue: ${latestIssue}`
    );
  }

  if (
    signals.length === 0
  ) {

    return "";
  }

  return signals.join(" | ");
}

function combineReasoning(
  baseReasoning: string,
  memorySignal: string
): string {

  if (
    !memorySignal
  ) {

    return baseReasoning;
  }

  return `${baseReasoning} Agent memory: ${memorySignal}`;
}

// =======================================================
// PLAN STEP DETECTION
// =======================================================

function isExplicitReadOnlyRequest(
  request: string
): boolean {
  const normalized = request
    .toLowerCase()
    .replace(/[’‘]/g, "'");

  return (
    /\bdo not\s+(?:modify|change|edit|write|alter|update)\b/.test(normalized) ||
    /\bdon't\s+(?:modify|change|edit|write|alter|update)\b/.test(normalized) ||
    /\bwithout\s+(?:modifying|changing|editing|writing)\b/.test(normalized) ||
    /\bread[- ]only\b/.test(normalized) ||
    /\bno\s+(?:file\s+)?(?:changes|editing|modifications)\b/.test(normalized)
  );
}
function getCurrentPlanStep(
  context: AgentContext
): number {

  const history =
    context.toolHistory;

  if (
    !history.includes("projectScanner")
  ) {

    return 1;
  }

  if (
    !history.includes("fileReader")
  ) {

    return 2;
  }

  if (
    context.analysisRequests.length > 0 &&
    !history.includes("codeAnalyzer")
  ) {

    return 3;
  }

  if (
    context.userRequest
      .toLowerCase()
      .match(
        /(fix|change|modify|update|edit|implement|repair|correct|build)/
      ) &&
    history.includes("codeAnalyzer") &&
    !history.includes("fileEditor")
  ) {

    return 4;
  }

  if (
    !history.includes("testRunner")
  ) {

    return 5;
  }

  if (
    !history.includes("report")
  ) {

    return 6;
  }

  return 6;
}

// =======================================================
// TEST RESULT PARSER
// =======================================================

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

// =======================================================
// RELEVANT FILE SELECTION
// =======================================================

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

// =======================================================
// SOURCE FILE SELECTION
// =======================================================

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

// =======================================================
// FAILURE FILE EXTRACTION
// =======================================================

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

  const matches = [
    latestResult.match(
      /((?:tests|src)[\\/][A-Za-z0-9_.-]+(?:[\\/][A-Za-z0-9_.-]+)*\.ts)(?::\d+(?::\d+)?)?/m
    ),
  ];

  for (
    const match of matches
  ) {
    if (
      match &&
      match[1]
    ) {
      return match[1].replace(
        /\\/g,
        "/"
      );
    }
  }

  return undefined;
}

// =======================================================
// RELATIVE PATH
// =======================================================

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