import { AgentContext } from "./agentContext";
import { makeDecision } from "./decisionEngine";
import { executeTool } from "./toolExecutor";

export async function runAgentLoop(
  context: AgentContext
): Promise<string> {

  console.log("\n================================");
  console.log("          AGENT LOOP");
  console.log("================================");

  /*
   * Maximum number of autonomous decisions
   * the agent can make in a single run.
   */
  const maxSteps = 10;

  for (
    let step = 1;
    step <= maxSteps;
    step++
  ) {

    console.log(
      `\n=== AGENT STEP ${step} ===`
    );


    // =====================================================
    // AI DECISION
    // =====================================================

    const decision =
      makeDecision(context);

    console.log(
      `Decision: ${decision.decision}`
    );

    console.log(
      `Reasoning: ${decision.reasoning}`
    );

    console.log(
      `Next Action: ${decision.nextAction}`
    );

    console.log(
      `Tool: ${decision.tool}`
    );


    // =====================================================
    // TOOL VALIDATION
    // =====================================================

    const validTools = [
      "projectScanner",
      "codeAnalyzer",
      "fileReader",
      "fileEditor",
      "commandRunner",
      "testRunner",
      "report"
    ] as const;

    type AgentTool =
      typeof validTools[number];

    const selectedTool =
      decision.tool as AgentTool;

    console.log(
      "\n=== TOOL SELECTION ==="
    );

    console.log(
      `Selected Tool: ${selectedTool}`
    );

    if (
      !validTools.includes(
        selectedTool
      )
    ) {

      console.log(
        "Invalid or unsupported tool selected."
      );

      return (
        `Agent selected an unsupported tool: ${decision.tool}`
      );
    }


    // =====================================================
    // TOOL EXECUTION
    // =====================================================

    console.log(
      "\n=== TOOL EXECUTION ==="
    );

    try {

      const result =
        await executeTool(
          selectedTool,
          context.projectPath,
          decision.targetFile,
          context
        );


      console.log(
        "\n=== TOOL RESULT ==="
      );

      console.log(
        result
      );


      // ===================================================
      // RECORD TOOL EXECUTION
      // ===================================================

      /*
       * Every tool execution is recorded.
       *
       * This is important because the decision engine
       * uses toolHistory to know what has already happened.
       *
       * testRunner is also stored in testResults by
       * toolExecutor.ts, but it must still be recorded
       * here so the agent can count test attempts.
       */
      context.toolHistory.push(
        selectedTool
      );


      // ===================================================
      // RECORD SELECTED TOOL
      // ===================================================

      context.selectedTools.push(
        selectedTool
      );


      // ===================================================
      // UPDATE CONTEXT AFTER PROJECT SCAN
      // ===================================================

      if (
        selectedTool === "projectScanner"
      ) {

        try {

          const files =
            JSON.parse(result);

          if (
            Array.isArray(files)
          ) {

            context.discoveredFiles =
              files
                .map(
                  (item) => {

                    if (
                      typeof item ===
                      "string"
                    ) {

                      return item;
                    }

                    if (
                      item &&
                      typeof item ===
                        "object" &&
                      "path" in item &&
                      typeof item.path ===
                        "string"
                    ) {

                      return item.path;
                    }

                    return "";
                  }
                )
                .filter(Boolean);

            console.log(
              `\nAgent Context updated with ${context.discoveredFiles.length} discovered items.`
            );
          }

        } catch {

          console.log(
            "Could not parse project scanner result."
          );
        }
      }


      // ===================================================
      // UPDATE CONTEXT AFTER FILE READING
      // ===================================================

      if (
        selectedTool === "fileReader"
      ) {

        context.currentFileContent =
          result;

        if (
          decision.targetFile
        ) {

          context.currentFilePath =
            decision.targetFile;
        }

        console.log(
          `Current File: ${context.currentFilePath || "Unknown"}`
        );
      }


      // ===================================================
      // UPDATE CONTEXT AFTER CODE ANALYSIS
      // ===================================================

      if (
        selectedTool === "codeAnalyzer"
      ) {

        /*
         * Store the analyzed file as
         * the current file.
         */
        if (
          decision.targetFile
        ) {

          context.currentFilePath =
            decision.targetFile;
        }

        /*
         * Keep the analyzer output available
         * to later agent decisions.
         */
        context.currentFileContent =
          result;
      }


      // ===================================================
      // UPDATE CONTEXT AFTER COMMAND RUNNER
      // ===================================================

      if (
        selectedTool === "commandRunner"
      ) {

        /*
         * Command results can be useful when
         * investigating project problems.
         */
        context.testResults.push(
          result
        );
      }


      // ===================================================
      // TEST RUNNER RESULT
      // ===================================================

      if (
        selectedTool === "testRunner"
      ) {

        /*
         * testRunner already stores its result
         * inside executeTool().
         *
         * We only display the current count here.
         */
        console.log(
          "\nTest result stored in Agent Context."
        );

        console.log(
          `Total Test Results: ${context.testResults.length}`
        );

        console.log(
          `Total Test Runs: ${
            context.toolHistory.filter(
              (tool) =>
                tool === "testRunner"
            ).length
          }`
        );
      }


      // ===================================================
      // UPDATED AGENT CONTEXT
      // ===================================================

      console.log(
        "\n=== UPDATED AGENT CONTEXT ==="
      );

      console.log(
        `Discovered Files: ${context.discoveredFiles.length}`
      );

      console.log(
        `Tool History: ${context.toolHistory.join(", ")}`
      );

      console.log(
        `Selected Tools: ${context.selectedTools.join(", ")}`
      );

      if (
        context.currentFilePath
      ) {

        console.log(
          `Current File: ${context.currentFilePath}`
        );
      }

      console.log(
        `Test Results: ${context.testResults.length}`
      );


      // ===================================================
      // REPORT = FINAL RESULT
      // ===================================================

      if (
        selectedTool === "report"
      ) {

        console.log(
          "\n=== AGENT LOOP COMPLETE ==="
        );

        return result;
      }


      // ===================================================
      // CONTINUE AUTONOMOUSLY
      // ===================================================

      console.log(
        `\nAgent will continue to step ${step + 1}.`
      );
    }

    catch (error) {

      console.log(
        "\nTool execution failed."
      );

      if (
        error instanceof Error
      ) {

        console.log(
          error.message
        );

        /*
         * Store the error so the next
         * agent decision can potentially
         * investigate it.
         */
        context.testResults.push(
          `Tool execution error: ${error.message}`
        );

      } else {

        context.testResults.push(
          "Tool execution error: Unknown error."
        );
      }

      /*
       * Stop this run rather than hiding
       * an unexpected tool failure.
       */
      return (
        "Tool execution failed."
      );
    }
  }


  // =======================================================
  // MAXIMUM STEP LIMIT
  // =======================================================

  console.log(
    "\n=== AGENT LOOP STOPPED ==="
  );

  console.log(
    `Maximum autonomous steps reached: ${maxSteps}`
  );

  return (
    `Agent reached the maximum number of steps (${maxSteps}) without completing the task.`
  );
}


