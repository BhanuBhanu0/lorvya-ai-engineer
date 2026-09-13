import { AgentTask } from "./task";
import { PlanStep } from "./planner";

export function createLocalPlan(
  task: AgentTask
): PlanStep[] {
  console.log("\n=== LOCAL PLANNER ===");
  console.log("Creating a temporary plan without using Gemini...");

  return [
    {
      step: 1,
      description: "Inspect the project structure.",
    },
    {
      step: 2,
      description: "Read the relevant source files.",
    },
    {
      step: 3,
      description: `Analyze the code for the user's goal: ${task.goal}`,
    },
    {
      step: 4,
      description: "Make the required code changes.",
    },
    {
      step: 5,
      description: "Run tests and check for errors.",
    },
    {
      step: 6,
      description: "Report what was completed.",
    },
  ];
}