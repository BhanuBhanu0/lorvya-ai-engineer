import fs from "fs";
import path from "path";

export async function readFile(
  projectPath: string,
  filePath: string
): Promise<string> {
  const fullPath = path.isAbsolute(filePath)
    ? filePath
    : path.join(projectPath, filePath);

  console.log(`Reading file: ${fullPath}`);

  if (!fs.existsSync(fullPath)) {
    throw new Error(`File not found: ${fullPath}`);
  }

  const stats = fs.statSync(fullPath);

  if (!stats.isFile()) {
    throw new Error(`Path is not a file: ${fullPath}`);
  }

  return fs.readFileSync(fullPath, "utf-8");
}