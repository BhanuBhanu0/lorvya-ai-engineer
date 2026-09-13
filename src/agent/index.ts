import readline from "readline";
import { createAgentContext } from "./agentContext";
import { runAgentLoop } from "./agentLoop";

async function main(): Promise<void> {
  console.log("\n================================");
  console.log("      AI SOFTWARE ENGINEER");
  console.log("================================");

  const projectPath = process.cwd();

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  const task = await new Promise<string>((resolve) => {
    rl.question("\nWhat do you want me to do? ", (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });

  const finalTask =
    task ||
    "Analyze this project and report its structure.";

  console.log("\nProject Path:");
  console.log(projectPath);

  console.log("\nUser Task:");
  console.log(finalTask);

  console.log("\nCreating Agent Context...");

  const context = createAgentContext(
    finalTask,
    projectPath
  );

  console.log("Agent Context created.");

  try {
    const result = await runAgentLoop(context);

    console.log("\n================================");
    console.log("        FINAL AGENT RESULT");
    console.log("================================");

    console.log(result);
  } catch (error) {
    console.error("\nAgent execution failed.");

    if (error instanceof Error) {
      console.error(error.message);
    } else {
      console.error(error);
    }

    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error("\nUnexpected error:");
  console.error(error);
  process.exitCode = 1;
});
