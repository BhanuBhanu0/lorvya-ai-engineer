import fs from "fs";

export interface CodeAnalysisResult {
  file: string;
  lines: number;
  characters: number;
  functions: number;
  imports: number;
  classes: number;
}

export function analyzeCode(
  content: string,
  filePath: string = "unknown"
): CodeAnalysisResult {
  const lines = content.split(/\r?\n/).length;
  const characters = content.length;

  const functions = (
    content.match(
      /\b(function\s+\w+|async\s+function\s+\w+|\w+\s*=\s*(async\s*)?\([^)]*\)\s*=>)/g
    ) || []
  ).length;

  const imports = (
    content.match(/^\s*import\s+/gm) || []
  ).length;

  const classes = (
    content.match(/\bclass\s+\w+/g) || []
  ).length;

  return {
    file: filePath,
    lines,
    characters,
    functions,
    imports,
    classes,
  };
}

export function analyzeCodeFile(
  filePath: string
): CodeAnalysisResult {
  const content = fs.readFileSync(
    filePath,
    "utf-8"
  );

  return analyzeCode(
    content,
    filePath
  );
}