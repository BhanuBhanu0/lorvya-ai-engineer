import { createLocalPlan } from "../agent/localPlanner";
import { createAIPlan } from "../agent/aiPlanner";
import { parsePlan } from "../agent/planParser";
import { AgentTask } from "../agent/task";
import { PlanStep } from "../agent/planner";

export type AIModel =
  | "gemini"
  | "local";

export async function askAI(
  model: AIModel,
  task: AgentTask
): Promise<PlanStep[]> {
  console.log("\n=== AI MODEL MANAGER ===");
  console.log(`Selected AI model: ${model}`);

  if (model === "gemini") {
    console.log(
      "Using Gemini AI planner."
    );

    const planText =
      await createAIPlan(task);

    return parsePlan(planText);
  }

  console.log(
    "Using local AI fallback."
  );

  return createLocalPlan(task);
}
