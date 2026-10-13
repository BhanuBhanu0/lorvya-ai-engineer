
import fs from "fs";
import path from "path";

export interface ProjectFile {
  name: string;
  path: string;
  type: "file" | "directory";
}

const IGNORED_DIRECTORIES = new Set([
  "node_modules",
  ".git",
  "dist",
  "build",
  ".venv",
  "venv",
  "coverage",
]);

const IGNORED_FILES = new Set([
  ".agent-history.json",
  ".agent-memory.json",
  "agent-output.txt",
  "users.json",
  "sessions.json",
]);

function shouldIgnore(name: string): boolean {
  // Exclude environment files and common secret files.
  if (
    name === ".env" ||
    name.startsWith(".env.") ||
    name === ".env.example"
  ) {
    return true;
  }

  if (IGNORED_FILES.has(name)) {
    return true;
  }

  // Exclude private keys and certificate files.
  if (
    /\.(pem|key|p12|pfx)$/i.test(name) ||
    name === "id_rsa" ||
    name === "id_ed25519"
  ) {
    return true;
  }

  return false;
}

export function scanProject(projectPath: string): ProjectFile[] {
  const resolvedProjectPath = path.resolve(projectPath);

  if (!fs.existsSync(resolvedProjectPath)) {
    throw new Error(
      `Project path does not exist: ${resolvedProjectPath}`
    );
  }

  if (!fs.statSync(resolvedProjectPath).isDirectory()) {
    throw new Error("Project path must be a directory.");
  }

  const results: ProjectFile[] = [];

  function scan(currentPath: string): void {
    const entries = fs.readdirSync(currentPath, {
      withFileTypes: true,
    });

    for (const entry of entries) {
      if (shouldIgnore(entry.name)) {
        continue;
      }

      if (
        entry.isDirectory() &&
        IGNORED_DIRECTORIES.has(entry.name)
      ) {
        continue;
      }

      const fullPath = path.join(currentPath, entry.name);

      // Do not follow symbolic links.
      if (entry.isSymbolicLink()) {
        continue;
      }

      if (entry.isDirectory()) {
        results.push({
          name: entry.name,
          path: fullPath,
          type: "directory",
        });

        scan(fullPath);
      } else if (entry.isFile()) {
        results.push({
          name: entry.name,
          path: fullPath,
          type: "file",
        });
      }
    }
  }

  scan(resolvedProjectPath);

  return results;
}
