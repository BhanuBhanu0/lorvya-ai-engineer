import fs from "fs";
import path from "path";

export interface ProjectFile {
  name: string;
  path: string;
  type: "file" | "directory";
}

export function scanProject(projectPath: string): ProjectFile[] {
  if (!fs.existsSync(projectPath)) {
    throw new Error(`Project path does not exist: ${projectPath}`);
  }

  const results: ProjectFile[] = [];

  function scan(currentPath: string): void {
    const entries = fs.readdirSync(currentPath, {
      withFileTypes: true,
    });

    for (const entry of entries) {
      const fullPath = path.join(currentPath, entry.name);

      // Ignore unnecessary folders
      if (
        entry.isDirectory() &&
        ["node_modules", ".git", "dist", "build"].includes(entry.name)
      ) {
        continue;
      }

      if (entry.isDirectory()) {
        results.push({
          name: entry.name,
          path: fullPath,
          type: "directory",
        });

        scan(fullPath);
      } else {
        results.push({
          name: entry.name,
          path: fullPath,
          type: "file",
        });
      }
    }
  }

  scan(projectPath);

  return results;
}