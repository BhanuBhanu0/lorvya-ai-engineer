import fs from "fs";

export interface CodeAnalysisResult {
  file: string;
  lines: number;
  characters: number;
  functions: number;
  imports: number;
  classes: number;
  exports: number;
  interfaces: number;
  typeAliases: number;
  asyncFunctions: number;
  comments: number;
}

export function analyzeCode(
  content: string,
  filePath: string = "unknown"
): CodeAnalysisResult {
  const lines = content.split(/\r?\n/).length;
  const characters = content.length;

  const functions = (
    content.match(
      /\bfunction\s+\w+|\basync\s+function\s+\w+|\b\w+\s*=\s*(?:async\s*)?\([^)]*\)\s*=>/g
    ) || []
  ).length;

  const imports = (
    content.match(/^\s*import\s+/gm) || []
  ).length;

  const classes = (
    content.match(/\bclass\s+\w+/g) || []
  ).length;

  const exports = (
    content.match(/^\s*export\s+/gm) || []
  ).length;

  const interfaces = (
    content.match(/\binterface\s+\w+/g) || []
  ).length;

  const typeAliases = (
    content.match(/\btype\s+\w+\s*=/g) || []
  ).length;

  const asyncFunctions = (
    content.match(
      /\basync\s+function\s+\w+|\basync\s*\([^)]*\)\s*=>/g
    ) || []
  ).length;

  const comments = (
    content.match(/\/\/.*|\/\*[\s\S]*?\*\//g) || []
  ).length;

  return {
    file: filePath,
    lines,
    characters,
    functions,
    imports,
    classes,
    exports,
    interfaces,
    typeAliases,
    asyncFunctions,
    comments,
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