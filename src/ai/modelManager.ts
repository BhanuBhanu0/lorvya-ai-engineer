import { createLocalPlan } from "../agent/localPlanner";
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
      "Gemini is selected, but the current implementation uses the local fallback."
    );
  } else {
    console.log("Using local AI fallback.");
  }

  return createLocalPlan(task);
}