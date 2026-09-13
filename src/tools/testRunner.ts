import { exec } from "child_process";

export interface TestRunResult {
  success: boolean;
  command: string;
  exitCode: number | null;
  stdout: string;
  stderr: string;
}

export function runTests(
  projectPath: string
): Promise<string> {

  return new Promise((resolve) => {

    console.log("\n=== TEST RUNNER ===");
    console.log(`Project: ${projectPath}`);
    console.log("Running: npm test\n");

    const command = "npm test";

    exec(
      command,
      {
        cwd: projectPath,
        windowsHide: true,
        maxBuffer: 10 * 1024 * 1024
      },
      (error, stdout, stderr) => {

        const exitCode =
          error && typeof error.code === "number"
            ? error.code
            : error
              ? 1
              : 0;

        const success =
          !error;

        const result: TestRunResult = {
          success,
          command,
          exitCode,
          stdout: stdout || "",
          stderr: stderr || ""
        };

        console.log(
          `Test Runner completed. Success: ${success}`
        );

        console.log(
          `Exit Code: ${exitCode}`
        );

        if (stdout) {
          console.log("\n=== TEST STDOUT ===");
          console.log(stdout);
        }

        if (stderr) {
          console.log("\n=== TEST STDERR ===");
          console.log(stderr);
        }

        resolve(
          JSON.stringify(
            result,
            null,
            2
          )
        );
      }
    );
  });
}