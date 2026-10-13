
import fs from "node:fs";
import path from "node:path";

const workspaceRoot = path.resolve(
  process.env.WORKSPACE_ROOT ??
    path.join(process.cwd(), "workspaces")
);

function validateUserId(userId: string): void {
  if (
    typeof userId !== "string" ||
    !/^[a-f0-9-]{36}$/i.test(userId)
  ) {
    throw new Error("Invalid authenticated user ID.");
  }
}

export function getUserWorkspace(userId: string): string {
  validateUserId(userId);

  fs.mkdirSync(workspaceRoot, {
    recursive: true,
  });

  const resolvedRoot = fs.realpathSync(workspaceRoot);
  const workspacePath = path.resolve(resolvedRoot, userId);

  if (
    path.dirname(workspacePath) !== resolvedRoot ||
    workspacePath === resolvedRoot
  ) {
    throw new Error("Invalid workspace path.");
  }

  if (fs.existsSync(workspacePath)) {
    const stats = fs.lstatSync(workspacePath);

    if (stats.isSymbolicLink() || !stats.isDirectory()) {
      throw new Error("Workspace must be a real directory.");
    }

    const actualPath = fs.realpathSync(workspacePath);

    if (path.dirname(actualPath) !== resolvedRoot) {
      throw new Error("Workspace path is outside the workspace root.");
    }
  } else {
    fs.mkdirSync(workspacePath);
  }

  return workspacePath;
}
