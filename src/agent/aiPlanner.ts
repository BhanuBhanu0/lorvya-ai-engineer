import { askGemini } from "../ai/gemini";
import { AgentTask } from "./task";

export async function createAIPlan(
  task: AgentTask
): Promise<string> {
  console.log("\n=== AI PLANNER ===");
  console.log("Asking Gemini to create a plan...");

  const prompt = `
You are an AI Software Engineer.

The user has given you this task:

"${task.goal}"

Create a simple software-engineering plan.

Give exactly 5 numbered steps.

Each step should be short and actionable.

Do not write code.
Do not use markdown tables.
Only return the numbered plan.
`;

  const plan = await askGemini(prompt);

  console.log("Gemini created the plan.");

  return plan;
}