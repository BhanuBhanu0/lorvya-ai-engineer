import fs from "node:fs";
import path from "node:path";

function isPathInside(parent: string, candidate: string): boolean {
  const relative = path.relative(parent, candidate);

  return (
    relative !== "" &&
    relative !== ".." &&
    !relative.startsWith(".." + path.sep) &&
    !path.isAbsolute(relative)
  );
}

function getWorkspaceRoot(): string {
  const configuredRoot =
    process.env.WORKSPACE_ROOT ??
    path.join(process.cwd(), "workspaces");

  fs.mkdirSync(configuredRoot, { recursive: true });

  return fs.realpathSync(configuredRoot);
}

export function writeFile(
  projectPath: string,
  targetFile: string,
  content: string,
): string {
  if (
    typeof projectPath !== "string" ||
    projectPath.trim() === "" ||
    typeof targetFile !== "string" ||
    targetFile.trim() === "" ||
    typeof content !== "string"
  ) {
    throw new Error("Invalid file editing arguments.");
  }

  const workspaceRoot = getWorkspaceRoot();
  const project = path.resolve(projectPath);

  // The project must be inside the approved workspace.
  if (!isPathInside(workspaceRoot, project)) {
    throw new Error(
      "Project path must be inside an approved user workspace.",
    );
  }

  if (!fs.existsSync(project)) {
    throw new Error("Project directory does not exist.");
  }

  // Reject symbolic links in the project path.
  const relativeProject = path.relative(workspaceRoot, project);
  let current = workspaceRoot;

  for (const part of relativeProject.split(path.sep)) {
    if (!part) continue;

    current = path.join(current, part);
    const stats = fs.lstatSync(current);

    if (stats.isSymbolicLink()) {
      throw new Error("Symbolic links are not allowed.");
    }
  }

  const realProject = fs.realpathSync(project);

  if (!isPathInside(workspaceRoot, realProject)) {
    throw new Error("Project path resolves outside the workspace.");
  }

  if (!fs.statSync(realProject).isDirectory()) {
    throw new Error("Project path must be a directory.");
  }

  // Resolve and validate the destination file.
  const destination = path.resolve(realProject, targetFile);

  if (!isPathInside(realProject, destination)) {
    throw new Error(
      "File editing outside the project directory is not allowed.",
    );
  }

  const relativeFile = path.relative(realProject, destination);
  const parts = relativeFile.split(path.sep);
  current = realProject;

  // Reject symbolic links and invalid parent components.
  for (let i = 0; i < parts.length; i++) {
    current = path.join(current, parts[i]);

    if (!fs.existsSync(current)) {
      if (i < parts.length - 1) {
        throw new Error("Parent directory does not exist.");
      }

      break;
    }

    const stats = fs.lstatSync(current);

    if (stats.isSymbolicLink()) {
      throw new Error(
        "Editing through symbolic links is not allowed.",
      );
    }

    if (i < parts.length - 1 && !stats.isDirectory()) {
      throw new Error("A parent path component is not a directory.");
    }

    if (i === parts.length - 1 && !stats.isFile()) {
      throw new Error("Target must be a regular file.");
    }
  }

  // Recheck the destination boundary before writing.
  const finalPath = path.resolve(realProject, relativeFile);

  if (!isPathInside(realProject, finalPath)) {
    throw new Error(
      "File editing outside the project directory is not allowed.",
    );
  }

  fs.writeFileSync(finalPath, content, {
    encoding: "utf8",
    flag: "w",
  });

  return `File successfully written: ${finalPath}`;
}