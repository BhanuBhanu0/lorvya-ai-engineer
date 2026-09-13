import fs from "fs";
import path from "path";

export function writeFile(
  projectPath: string,
  targetFile: string,
  content: string
): string {
  const fullPath = path.isAbsolute(targetFile)
    ? targetFile
    : path.join(projectPath, targetFile);

  const resolvedProjectPath = path.resolve(projectPath);
  const resolvedFilePath = path.resolve(fullPath);

  if (
    resolvedFilePath !== resolvedProjectPath &&
    !resolvedFilePath.startsWith(resolvedProjectPath + path.sep)
  ) {
    throw new Error(
      "File editing outside the project directory is not allowed."
    );
  }

  fs.writeFileSync(resolvedFilePath, content, "utf8");

  return `File successfully written: ${resolvedFilePath}`;
}
