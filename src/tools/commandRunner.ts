
import { execFile } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const DOCKER_IMAGE = "node:24-bookworm-slim";
const COMMAND_TIMEOUT_MS = 30_000;
const MAX_OUTPUT_BYTES = 1024 * 1024;

const ALLOWED_COMMANDS = new Set([
  "node --version",
  "npm test",
  "npm run test",
  "npm run test:unit",
  "npx tsc --noEmit",
]);

function getWorkspaceRoot(): string {
  const configuredRoot =
    process.env.WORKSPACE_ROOT ??
    path.join(process.cwd(), "workspaces");

  fs.mkdirSync(configuredRoot, { recursive: true });

  return fs.realpathSync(configuredRoot);
}

function validateProjectPath(projectPath: string): string {
  if (typeof projectPath !== "string" || projectPath.trim() === "") {
    throw new Error("Project path must be a valid directory.");
  }

  const workspaceRoot = getWorkspaceRoot();
  const resolvedPath = path.resolve(projectPath);

  // Reject the workspace root itself and paths outside it.
  const relativePath = path.relative(workspaceRoot, resolvedPath);

  if (
    relativePath === "" ||
    relativePath === ".." ||
    relativePath.startsWith(`..${path.sep}`) ||
    path.isAbsolute(relativePath)
  ) {
    throw new Error(
      "Project path must be inside an approved user workspace.",
    );
  }

  if (!fs.existsSync(resolvedPath)) {
    throw new Error("Project directory does not exist.");
  }

  // Reject symbolic links in each path component.
  let currentPath = workspaceRoot;

  for (const part of relativePath.split(path.sep)) {
    if (!part || part === ".") {
      continue;
    }

    currentPath = path.join(currentPath, part);

    if (!fs.existsSync(currentPath)) {
      throw new Error("Project directory does not exist.");
    }

    if (fs.lstatSync(currentPath).isSymbolicLink()) {
      throw new Error(
        "Symbolic links are not allowed in workspace paths.",
      );
    }
  }

  if (!fs.statSync(resolvedPath).isDirectory()) {
    throw new Error("Project path must be a directory.");
  }

  // Confirm the resolved directory remains inside the workspace.
  const actualPath = fs.realpathSync(resolvedPath);
  const actualRelative = path.relative(workspaceRoot, actualPath);

  if (
    actualRelative === "" ||
    actualRelative === ".." ||
    actualRelative.startsWith(`..${path.sep}`) ||
    path.isAbsolute(actualRelative)
  ) {
    throw new Error(
      "Project path resolves outside the workspace root.",
    );
  }

  return actualPath;
}

function getCommandArgs(command: string): string[] {
  switch (command) {
    case "node --version":
      return ["node", "--version"];

    case "npm test":
    case "npm run test":
      return ["npm", "run", "test"];

    case "npm run test:unit":
      return ["npm", "run", "test:unit"];

    case "npx tsc --noEmit":
      return ["npx", "--no-install", "tsc", "--noEmit"];

    default:
      throw new Error("Command is not allowed.");
  }
}

export function runCommand(
  command: string,
  projectPath: string,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const normalizedCommand = command.trim();

    if (!ALLOWED_COMMANDS.has(normalizedCommand)) {
      reject(new Error("Command is not allowed."));
      return;
    }

    let safeProjectPath: string;
    let commandArgs: string[];

    try {
      safeProjectPath = validateProjectPath(projectPath);
      commandArgs = getCommandArgs(normalizedCommand);
      const testCommands = new Set([
        "npm test",
        "npm run test",
        "npm run test:unit",
      ]);

      if (
        testCommands.has(normalizedCommand) &&
        !fs.existsSync(path.join(safeProjectPath, "package.json"))
      ) {
        throw new Error(
          "No package.json found in the project workspace. Upload or create a project before running tests.",
        );
      }
    } catch (error) {
      reject(error);
      return;
    }

    const dockerArgs = [
      "run",
      "--rm",

      // Network and resource restrictions.
      "--network",
      "none",
      "--memory",
      "512m",
      "--cpus",
      "1",
      "--pids-limit",
      "64",

      // Container hardening.
      "--read-only",
      "--cap-drop",
      "ALL",
      "--security-opt",
      "no-new-privileges",
      "--tmpfs",
      "/tmp:rw,noexec,nosuid,size=64m",
      "--user",
      "node",

      // Mount only the approved project workspace.
      "--mount",
      `type=bind,source=${safeProjectPath},target=/workspace,readonly`,
      "--workdir",
      "/workspace",

      DOCKER_IMAGE,
      ...commandArgs,
    ];

    execFile(
      "docker",
      dockerArgs,
      {
        windowsHide: true,
        timeout: COMMAND_TIMEOUT_MS,
        maxBuffer: MAX_OUTPUT_BYTES,
        shell: false,
      },
      (error, stdout, stderr) => {
        if (error) {
          const message = (
            stderr ||
            stdout ||
            error.message
          ).slice(0, 4000);

          reject(new Error(message));
          return;
        }

        resolve(stdout.trim());
      },
    );
  });
}
