import { PlanStep } from "./planner";

export function parsePlan(planText: string): PlanStep[] {
  console.log("\n=== PLAN PARSER ===");
  console.log("Converting AI plan into structured steps...");

  const lines = planText
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  const steps: PlanStep[] = [];

  for (const line of lines) {
    const match = line.match(/^(\d+)[.)]\s*(.+)$/);

    if (!match) {
      continue;
    }

    steps.push({
      step: Number(match[1]),
      description: match[2].trim(),
    });
  }

  if (steps.length === 0) {
    throw new Error(
      "Could not parse the AI-generated plan."
    );
  }

  console.log(
    `Successfully parsed ${steps.length} plan steps.`
  );

  return steps;
}