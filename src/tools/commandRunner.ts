import { exec } from "child_process";

export function runCommand(
  command: string,
  projectPath: string
): Promise<string> {
  return new Promise((resolve, reject) => {
    console.log(`Running command: ${command}`);
    console.log(`Working directory: ${projectPath}`);

    exec(
      command,
      {
        cwd: projectPath,
        windowsHide: true,
      },
      (error, stdout, stderr) => {
        if (error) {
          reject(
            new Error(
              stderr || error.message
            )
          );
          return;
        }

        resolve(stdout.trim());
      }
    );
  });
}