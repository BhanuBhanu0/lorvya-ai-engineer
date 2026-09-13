import { AgentTask } from "./task";

export interface PlanStep {
  step: number;
  description: string;
}

export function createPlan(task: AgentTask): PlanStep[] {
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