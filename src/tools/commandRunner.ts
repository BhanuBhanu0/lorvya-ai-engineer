import { exec } from "child_process";

const ALLOWED_COMMANDS = [
  /^node\s+--version$/,
  /^npm\s+(test|run\s+\w+)$/,
  /^npx\s+tsc(\s+--noEmit)?$/,
];

function validateCommand(command: string): void {
  const normalizedCommand = command.trim();

  const isAllowed = ALLOWED_COMMANDS.some(
    (pattern) => pattern.test(normalizedCommand)
  );

  if (!isAllowed) {
    throw new Error(
      `Command is not allowed: ${normalizedCommand}`
    );
  }
}

export function runCommand(
  command: string,
  projectPath: string
): Promise<string> {
  return new Promise((resolve, reject) => {
    try {
      validateCommand(command);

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
    } catch (error) {
      reject(error);
    }
  });
}