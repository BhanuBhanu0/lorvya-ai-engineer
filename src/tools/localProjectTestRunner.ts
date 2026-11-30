import { execFile } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

export interface LocalProjectTestResult {
  success: boolean;
  command: string;
  exitCode: number | null;
  stdout: string;
  stderr: string;
}

const TIMEOUT_MS = 120_000;
const MAX_OUTPUT_BYTES = 1024 * 1024;

export function runLocalProjectTests(): Promise<LocalProjectTestResult> {
  return new Promise((resolve) => {
    const projectPath = path.resolve(process.cwd());
    const packageFile = path.join(projectPath, "package.json");
    const npmCli = process.env.npm_execpath;

    if (
      !fs.existsSync(packageFile) ||
      !fs.statSync(packageFile).isFile() ||
      !npmCli ||
      !fs.existsSync(npmCli) ||
      path.basename(npmCli).toLowerCase() !== "npm-cli.js"
    ) {
      resolve({
        success: false,
        command: "npm run test:unit",
        exitCode: null,
        stdout: "",
        stderr: "Local project or npm CLI could not be verified.",
      });
      return;
    }

    execFile(
      process.execPath,
      [npmCli, "run", "test:unit"],
      {
        cwd: projectPath,
        windowsHide: true,
        timeout: TIMEOUT_MS,
        maxBuffer: MAX_OUTPUT_BYTES,
        shell: false,
      },
      (error, stdout, stderr) => {
        resolve({
          success: !error,
          command: "npm run test:unit",
          exitCode: error ? (typeof error.code === "number" ? error.code : 1) : 0,
          stdout: String(stdout).slice(0, 12000),
          stderr: String(stderr || (error ? error.message : "")).slice(0, 4000),
        });
      },
    );
  });
}
