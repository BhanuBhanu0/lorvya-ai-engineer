
import { runCommand } from "./commandRunner";

export interface TestRunResult {
  success: boolean;
  command: string;
  exitCode: number | null;
  stdout: string;
  stderr: string;
}

export async function runTests(
  projectPath: string,
): Promise<string> {
  const command = "npm run test:unit";

  console.log("\n=== TEST RUNNER ===");
  console.log(`Project: ${projectPath}`);
  console.log(`Running in Docker sandbox: ${command}\n`);

  let result: TestRunResult;

  try {
    const stdout = await runCommand(command, projectPath);

    result = {
      success: true,
      command,
      exitCode: 0,
      stdout,
      stderr: "",
    };
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "An unknown error occurred while running tests.";

    result = {
      success: false,
      command,
      exitCode: 1,
      stdout: "",
      stderr: message.slice(0, 4000),
    };
  }

  console.log(`Test Runner completed. Success: ${result.success}`);
  console.log(`Exit Code: ${result.exitCode}`);

  return JSON.stringify(result, null, 2);
}
