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
    const numberedLine = line.match(/^(\d+)[.)](?:\s*(.*))$/);

    if (!numberedLine) {
      continue;
    }

    const stepNumber = Number(numberedLine[1]);
    const description = numberedLine[2].trim();

    if (!description) {
      throw new Error(
        "Plan steps must have non-empty descriptions."
      );
    }

    steps.push({
      step: stepNumber,
      description,
    });
  }

  if (steps.length === 0) {
    throw new Error(
      "Could not parse the AI-generated plan."
    );
  }

  for (let index = 0; index < steps.length; index++) {
    if (steps[index].step !== index + 1) {
      throw new Error(
        "Plan steps must be numbered consecutively starting at 1."
      );
    }
  }

  console.log(
    `Successfully parsed ${steps.length} plan steps.`
  );

  return steps;
}