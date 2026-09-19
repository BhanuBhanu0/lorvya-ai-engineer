import { AgentContext } from "./agentContext";
import { makeDecision } from "./decisionEngine";
import { executeTool } from "./toolExecutor";
import { analyzeFailure } from "./errorRecovery";
import {
  createRetryState,
  evaluateRetry
} from "./retryController";
import { createPlan } from "./planner";

export async function runAgentLoop(
  context: AgentContext
): Promise<string> {

  console.log("\n================================");
  console.log("          AGENT LOOP");
  console.log("================================");

  // ============================================
  // CREATE AGENT PLAN
  // ============================================

  if (context.analysisRequests.length === 0) {

    const plan = createPlan({
      goal: context.taskGoal,
      createdAt: new Date()
    });

    context.analysisRequests =
      plan.map(
        (planStep) => planStep.description
      );
  }

  console.log("\n=== AGENT PLAN ===");

  context.analysisRequests.forEach(
    (planStep, index) => {
      console.log(
        `${index + 1}. ${planStep}`
      );
    }
  );

  // ============================================
  // RETRY STATE
  // ============================================

  const retryState = createRetryState();

  // ============================================
  // AGENT LOOP
  // ============================================

  for (let step = 1; step <= 10; step++) {

    // ==========================================
    // CURRENT PLAN STEP
    // ==========================================

    if (
      context.completedPlanSteps.length > 0
    ) {

      const nextPlanStep =
        context.completedPlanSteps[
          context.completedPlanSteps.length - 1
        ] + 1;

      if (
        nextPlanStep <=
        context.analysisRequests.length
      ) {

        context.currentPlanStep =
          nextPlanStep;
      }
    }

    console.log(
      `\n=== AGENT STEP ${step} ===`
    );

    console.log(
      `Current Plan Step: ${
        context.currentPlanStep
      }`
    );

    console.log(
      `Plan: ${
        context.analysisRequests[
          context.currentPlanStep - 1
        ]
      }`
    );

    // ==========================================
    // MAKE DECISION
    // ==========================================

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

    // ==========================================
    // FINISH
    // ==========================================

    if (
      decision.tool === "none"
    ) {

      console.log(
        "\n=== AGENT LOOP COMPLETE ==="
      );

      return decision.reasoning;
    }

    const selectedTool =
      decision.tool;

    // ==========================================
    // RECORD TOOL SELECTION
    // ==========================================

    context.toolHistory.push(
      selectedTool
    );

    context.selectedTools.push(
      selectedTool
    );

    console.log(
      "\n=== TOOL SELECTION ==="
    );

    console.log(
      `Selected Tool: ${selectedTool}`
    );

    // ==========================================
    // TOOL EXECUTION
    // ==========================================

    let result: string;
    let testFailed = false;

    try {

      console.log(
        "\n=== TOOL EXECUTION ==="
      );

      result =
        await executeTool(
          selectedTool,
          context.projectPath,
          decision.targetFile,
          context
        );

      console.log(
        "\n=== TOOL RESULT ==="
      );

      console.log(result);

      // ========================================
      // PROJECT SCANNER
      // ========================================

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
              files.filter(
                (
                  file
                ): file is string =>
                  typeof file === "string"
              );

            console.log(
              `\nAgent Context updated with ${
                context.discoveredFiles.length
              } discovered items.`
            );
          }

        } catch {

          console.log(
            "Could not parse project scanner result."
          );
        }
      }

      // ========================================
      // TEST RUNNER
      // ========================================

      if (
        selectedTool === "testRunner"
      ) {

        testFailed =
          !result.includes(
            '"success":true'
          );

        /*
         * executeTool() already stores the
         * test result in context.testResults.
         */

        console.log(
          "\nTest result stored in Agent Context."
        );

        console.log(
          `Total Test Results: ${
            context.testResults.length
          }`
        );

        console.log(
          `Total Test Runs: ${
            context.toolHistory.filter(
              (tool) =>
                tool === "testRunner"
            ).length
          }`
        );

        // ======================================
        // ERROR RECOVERY
        // ======================================

        const recovery =
          analyzeFailure(context);

        console.log(
          "\n=== RECOVERY DECISION ==="
        );

        console.log(
          `Has Error: ${
            recovery.hasError
          }`
        );

        console.log(
          `Next Action: ${
            recovery.nextAction
          }`
        );

        if (
          recovery.recommendedTool
        ) {

          console.log(
            `Recommended Tool: ${
              recovery.recommendedTool
            }`
          );
        }

        if (
          recovery.hasError
        ) {

          console.log(
            "Error Recovery recommends investigating the failure."
          );

          // ====================================
          // RETRY CONTROLLER
          // ====================================

          const retryDecision =
            evaluateRetry(
              context,
              retryState
            );

          // IMPORTANT:
          // Persist the updated retry state.
          retryState.attempt =
            retryDecision.attempt;

          retryState.maxAttempts =
            retryDecision.maxAttempts;

          retryState.shouldRetry =
            retryDecision.shouldRetry;

          retryState.reason =
            retryDecision.reason;

          console.log(
            "\n=== RETRY CONTROLLER ==="
          );

          console.log(
            retryDecision.reason
          );

          console.log(
            `Retry Allowed: ${
              retryDecision.shouldRetry
            }`
          );

          if (
            !retryDecision.shouldRetry
          ) {

            console.log(
              "Retry Controller stopped further retries."
            );

            return (
              "Agent stopped after reaching the maximum retry attempts."
            );
          }
        }
      }

      // ========================================
      // PLAN STEP COMPLETION
      // ========================================

      if (!testFailed) {

        if (
          !context.completedPlanSteps.includes(
            context.currentPlanStep
          )
        ) {

          context.completedPlanSteps.push(
            context.currentPlanStep
          );

          console.log(
            `\nPlan Step ${
              context.currentPlanStep
            } completed.`
          );
        }

      } else {

        console.log(
          `\nPlan Step ${
            context.currentPlanStep
          } NOT completed because the test failed.`
        );
      }

      // ========================================
      // UPDATED CONTEXT
      // ========================================

      console.log(
        "\n=== UPDATED AGENT CONTEXT ==="
      );

      console.log(
        `Current Plan Step: ${
          context.currentPlanStep
        }`
      );

      console.log(
        `Completed Plan Steps: ${
          context.completedPlanSteps.length > 0
            ? context.completedPlanSteps.join(", ")
            : "None"
        }`
      );

      console.log(
        `Discovered Files: ${
          context.discoveredFiles.length
        }`
      );

      console.log(
        `Tool History: ${
          context.toolHistory.join(", ")
        }`
      );

      console.log(
        `Selected Tools: ${
          context.selectedTools.join(", ")
        }`
      );

      console.log(
        `Test Results: ${
          context.testResults.length
        }`
      );

      // ========================================
      // REPORT
      // ========================================

      if (
        selectedTool === "report"
      ) {

        console.log(
          "\n=== AGENT LOOP COMPLETE ==="
        );

        return result;
      }

      // ========================================
      // PLAN COMPLETE
      // ========================================

      if (
        context.completedPlanSteps.length >=
        context.analysisRequests.length
      ) {

        console.log(
          "\n=== AGENT LOOP COMPLETE ==="
        );

        return result;
      }

      console.log(
        `\nAgent will continue to step ${
          context.currentPlanStep + 1
        }.`
      );

    } catch (error) {

      console.error(
        "\nTool execution failed."
      );

      if (
        error instanceof Error
      ) {

        console.error(
          error.message
        );

      } else {

        console.error(error);
      }

      return "Tool execution failed.";
    }
  }

  // ============================================
  // MAXIMUM STEPS
  // ============================================

  console.log(
    "\n=== AGENT LOOP STOPPED ==="
  );

  console.log(
    "Maximum autonomous steps reached."
  );

  return (
    "Agent reached the maximum number of steps (10) without completing the task."
  );
}