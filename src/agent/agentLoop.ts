import { AgentContext } from "./agentContext";
import { makeDecision } from "./decisionEngine";
import { executeTool } from "./toolExecutor";
import { analyzeFailure } from "./errorRecovery";
import {
  createRetryState,
  evaluateRetry
} from "./retryController";
import { askAI } from "../ai/modelManager";
import {
  loadAgentMemory,
  saveAgentMemory
} from "./agentMemory";
import {
  recordTaskHistory
} from "./taskHistory";

const MAX_AUTONOMOUS_STEPS = 10;

export async function runAgentLoop(
  context: AgentContext,
  model: "gemini" | "local" = "local"
): Promise<string> {

  const recordHistory = (
    success: boolean,
    result: string
  ): void => {
    recordTaskHistory(
      context.projectPath,
      context.userRequest,
      success,
      context.changesMade,
      result
    );
  };

  console.log("\n================================");
  console.log("          AGENT LOOP");
  console.log("================================");

  // ============================================
  // LOAD PREVIOUS AGENT MEMORY
  // ============================================

  const previousMemory =
    loadAgentMemory(context.projectPath);

  if (
    previousMemory.observations ||
    previousMemory.decisionsMade ||
    previousMemory.knownIssues ||
    previousMemory.changesMade
  ) {

    context.observations.push(
      ...(previousMemory.observations ?? [])
    );

    context.decisionsMade.push(
      ...(previousMemory.decisionsMade ?? [])
    );

    context.knownIssues.push(
      ...(previousMemory.knownIssues ?? [])
    );

    context.changesMade.push(
      ...(previousMemory.changesMade ?? [])
    );

    context.observations.push(
      "Previous agent memory loaded successfully."
    );

    console.log(
      "\n=== AGENT MEMORY LOADED ==="
    );

    console.log(
      `Previous observations: ${
        previousMemory.observations?.length ?? 0
      }`
    );

    console.log(
      `Previous decisions: ${
        previousMemory.decisionsMade?.length ?? 0
      }`
    );

    console.log(
      `Previous known issues: ${
        previousMemory.knownIssues?.length ?? 0
      }`
    );

    console.log(
      `Previous changes: ${
        previousMemory.changesMade?.length ?? 0
      }`
    );
  }

  // ============================================
  // CREATE AGENT PLAN
  // ============================================

  if (
    context.analysisRequests.length === 0
  ) {

    const plan = await askAI(
      model,
      {
        goal: context.taskGoal,
        createdAt: new Date()
      }
    );

    context.analysisRequests =
      plan.map(
        (planStep) =>
          planStep.description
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

  const retryState =
    createRetryState();

  // ============================================
  // AGENT LOOP
  // ============================================

  for (
    let step = 1;
    step <= MAX_AUTONOMOUS_STEPS;
    step++
  ) {

    // ==========================================
    // CURRENT PLAN STEP
    // ==========================================

    if (context.completedPlanSteps.length > 0) {
      let nextPlanStep = 1;

      while (
        nextPlanStep <= context.analysisRequests.length &&
        context.completedPlanSteps.includes(nextPlanStep)
      ) {
        nextPlanStep++;
      }

      if (nextPlanStep <= context.analysisRequests.length) {
        context.currentPlanStep = nextPlanStep;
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

    context.decisionsMade.push(
      `Plan step ${context.currentPlanStep}: ${decision.decision} -> ${decision.tool}`
    );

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

      recordHistory(
        true,
        decision.reasoning
      );

      saveAgentMemory(context);

      console.log(
        "\n=== AGENT MEMORY SAVED ==="
      );

      console.log(
        "\n=== AGENT LOOP COMPLETE ==="
      );

      return decision.reasoning;
    }

    const selectedTool =
      decision.tool;

    // ==========================================
    // TOOL SELECTION
    // ==========================================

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

      // Record tool history only after
      // successful execution.
      context.toolHistory.push(
        selectedTool
      );

      context.selectedTools.push(
        selectedTool
      );

      console.log(
        "\n=== TOOL RESULT ==="
      );

      console.log(result);

      context.observations.push(
        `Plan step ${context.currentPlanStep}: ${selectedTool} returned a result.`
      );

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

            context.observations.push(
              `Project scanner discovered ${context.discoveredFiles.length} project items.`
            );

            console.log(
              `\nAgent Context updated with ${
                context.discoveredFiles.length
              } discovered items.`
            );
          }

        } catch {

          context.knownIssues.push(
            "Project scanner returned data that could not be parsed."
          );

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

        if (testFailed) {

          context.knownIssues.push(
            `Plan step ${context.currentPlanStep}: testRunner reported a failure.`
          );

        } else {

          context.observations.push(
            `Plan step ${context.currentPlanStep}: testRunner completed successfully.`
          );
        }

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

          context.observations.push(
            `Error recovery analyzed the failure at plan step ${context.currentPlanStep}.`
          );

          // ====================================
          // RETRY CONTROLLER
          // ====================================

          const retryDecision =
            evaluateRetry(
              context,
              retryState
            );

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

            context.knownIssues.push(
              "Retry Controller reached the maximum retry attempts."
            );

            recordHistory(
              false,
              "Agent stopped after reaching the maximum retry attempts."
            );

            saveAgentMemory(context);

            console.log(
              "\n=== AGENT MEMORY SAVED ==="
            );

            console.log(
              "Retry Controller stopped further retries."
            );

            return (
              "Agent stopped after reaching the maximum retry attempts."
            );
          }

        } else {

          // ====================================
          // SUCCESSFUL VERIFICATION
          // ====================================

          context.observations.push(
            `Plan step ${context.currentPlanStep}: verification passed successfully.`
          );

          console.log(
            "\n=== VERIFICATION PASSED ==="
          );

          console.log(
            "Tests passed successfully."
          );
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

          context.observations.push(
            `Plan step ${context.currentPlanStep} completed successfully.`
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
      // SAVE AGENT MEMORY
      // ========================================

      saveAgentMemory(context);

      console.log(
        "\n=== AGENT MEMORY SAVED ==="
      );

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

      console.log(
        `Observations: ${
          context.observations.length
        }`
      );

      console.log(
        `Decisions Made: ${
          context.decisionsMade.length
        }`
      );

      console.log(
        `Known Issues: ${
          context.knownIssues.length
        }`
      );

      // ========================================
      // REPORT
      // ========================================

      if (
        selectedTool === "report"
      ) {

        recordHistory(
          true,
          result
        );

        saveAgentMemory(context);

        console.log(
          "\n=== AGENT MEMORY SAVED ==="
        );

        console.log(
          "\n=== AGENT LOOP COMPLETE ==="
        );

        return result;
      }

      // ========================================
      // PLAN COMPLETE
      // ========================================

      if (
        context.analysisRequests.length > 0 &&
        context.analysisRequests.every((_, index) =>
          context.completedPlanSteps.includes(index + 1)
        ) &&
        selectedTool !== "testRunner"
      ) {

        recordHistory(
          true,
          result
        );

        saveAgentMemory(context);

        console.log(
          "\n=== AGENT MEMORY SAVED ==="
        );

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

        context.testResults.push(
          `Tool execution error: ${error.message}`
        );

        context.knownIssues.push(
          `Tool execution failed for ${selectedTool}: ${error.message}`
        );

        context.observations.push(
          `Tool ${selectedTool} failed during plan step ${context.currentPlanStep}.`
        );

        console.error(
          error.message
        );

      } else {

        context.testResults.push(
          "Tool execution error: Unknown error"
        );

        context.knownIssues.push(
          `Tool execution failed for ${selectedTool}: unknown error`
        );

        context.observations.push(
          `Tool ${selectedTool} failed during plan step ${context.currentPlanStep}.`
        );

        console.error(error);
      }

      recordHistory(
        false,
        "Tool execution failed."
      );

      saveAgentMemory(context);

      console.log(
        "\n=== AGENT MEMORY SAVED ==="
      );

      return "Tool execution failed.";
    }
  }

  // ============================================
  // MAXIMUM STEPS
  // ============================================

  context.knownIssues.push(
    "Agent reached the maximum autonomous step limit."
  );

  const finalResult =
    `Agent reached the maximum number of steps (${MAX_AUTONOMOUS_STEPS}) without completing the task.`;

  recordHistory(
    false,
    finalResult
  );

  saveAgentMemory(context);

  console.log(
    "\n=== AGENT MEMORY SAVED ==="
  );

  console.log(
    "\n=== AGENT LOOP STOPPED ==="
  );

  console.log(
    "Maximum autonomous steps reached."
  );

  return finalResult;
}