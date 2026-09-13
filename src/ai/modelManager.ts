import { createLocalPlan } from "../agent/localPlanner";
import { AgentTask } from "../agent/task";

export type AIModel =
  | "gemini"
  | "local";

export async function askAI(
  model: AIModel,
  task: AgentTask
): Promise<string> {
  console.log("\n=== AI MODEL MANAGER ===");
  console.log(`Selected AI model: ${model}`);

  if (model === "gemini") {
    console.log(
      "Gemini is selected, but the current implementation uses the local fallback."
    );

    const plan = createLocalPlan(task);

    return plan
      .map(
        (step) =>
          `${step.step}. ${step.description}`
      )
      .join("\n");
  }

  console.log("Using local AI fallback.");

  const plan = createLocalPlan(task);

  return plan
    .map(
      (step) =>
        `${step.step}. ${step.description}`
    )
    .join("\n");
}