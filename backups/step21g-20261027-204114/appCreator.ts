import fs from "node:fs";
import path from "node:path";
import { askGemini } from "../ai/gemini";

export function isAppCreationTask(task: string): boolean {
  const text = task.toLowerCase();
  const asksToCreate =
    /\b(create|build|make|generate|develop)\b/.test(text);
  const namesAnApp =
    /\b(app|application|website|web site|webpage|calculator|game)\b/.test(text);

  return asksToCreate && namesAnApp;
}

interface GeneratedFile {
  path: string;
  content: string;
}

function parseGeneratedFiles(response: string): GeneratedFile[] {
  const cleaned = response
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "");

  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    throw new Error("Gemini did not return valid JSON for the app files.");
  }

  if (
    !parsed ||
    typeof parsed !== "object" ||
    !("files" in parsed) ||
    !Array.isArray((parsed as { files: unknown }).files)
  ) {
    throw new Error('Gemini response must contain a "files" array.');
  }

  const files = (parsed as { files: unknown[] }).files;
  const allowed = new Set(["index.html", "style.css", "script.js"]);
  const seen = new Set<string>();

  for (const item of files) {
    if (!item || typeof item !== "object") {
      throw new Error("Gemini returned an invalid file entry.");
    }

    const candidate = item as Record<string, unknown>;
    if (
      typeof candidate.path !== "string" ||
      typeof candidate.content !== "string" ||
      !allowed.has(candidate.path) ||
      seen.has(candidate.path)
    ) {
      throw new Error("Only unique index.html, style.css, and script.js files are allowed.");
    }

    seen.add(candidate.path);
  }

  for (const required of allowed) {
    if (!seen.has(required)) {
      throw new Error(`Gemini omitted the required file: ${required}`);
    }
  }

  return files as GeneratedFile[];
}

export async function createWebApp(
  task: string,
  projectPath: string,
): Promise<string> {
  const projectRoot = path.resolve(projectPath);

  if (!fs.existsSync(projectRoot) || !fs.statSync(projectRoot).isDirectory()) {
    throw new Error("The selected project directory does not exist.");
  }

  const prompt = [
    "You are LORVYA AI, an expert web application developer.",
    "Create a complete, polished, responsive web app for this request:",
    task,
    "",
    "Return ONLY valid JSON with this exact shape:",
    '{"files":[{"path":"index.html","content":"..."},{"path":"style.css","content":"..."},{"path":"script.js","content":"..."}]}',
    "Include all three files. Use plain HTML, CSS, and browser JavaScript.",
    "Link style.css and script.js correctly from index.html.",
    "Do not use markdown fences, explanations, additional filenames, or external dependencies.",
    "Make the app functional, accessible, responsive, and visually polished.",
  ].join("\n");

  const response = await askGemini(prompt);
  const files = parseGeneratedFiles(response);

  const outputRoot = path.resolve(projectRoot, "generated-apps");
  if (
    outputRoot === projectRoot ||
    !outputRoot.startsWith(projectRoot + path.sep)
  ) {
    throw new Error("Generated app directory failed the safety check.");
  }

  fs.mkdirSync(outputRoot, { recursive: true });

  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const appDirectory = path.resolve(outputRoot, `app-${stamp}`);

  if (!appDirectory.startsWith(outputRoot + path.sep)) {
    throw new Error("Generated app path failed the safety check.");
  }

  fs.mkdirSync(appDirectory, { recursive: false });

  const written: string[] = [];
  for (const file of files) {
    const destination = path.resolve(appDirectory, file.path);
    if (path.dirname(destination) !== appDirectory) {
      throw new Error("Generated file path failed the safety check.");
    }

    fs.writeFileSync(destination, file.content, {
      encoding: "utf8",
      flag: "wx",
    });
    written.push(file.path);
  }

  return [
    "Web app created successfully.",
    `Location: ${appDirectory}`,
    `Files: ${written.join(", ")}`,
    "Open index.html in a browser to preview the app.",
  ].join("\n");
}