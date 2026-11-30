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
  approvalRequest?: (proposal: { title: string; description: string; files: Array<{ path: string; before: string; after: string }> }) => Promise<boolean>,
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

  let files: GeneratedFile[];
  try {
    const response = await askGemini(prompt);
    files = parseGeneratedFiles(response);
  } catch (error) {
    const isCalculator =
      /\bcalculator\b/i.test(task) &&
      /\b(create|build|make|generate|develop)\b/i.test(task);
    if (!isCalculator) throw error;

    console.warn("Gemini failed; using built-in calculator fallback.");
    files = [
      {
        path: "index.html",
        content: `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>LORVYA Calculator</title>
<link rel="stylesheet" href="style.css">
</head>
<body>
<main class="calculator">
<h1>LORVYA Calculator</h1>
<output id="display" aria-live="polite">0</output>
<div class="keys">
<button data-action="clear">AC</button><button data-action="delete">DEL</button><button data-op="/">÷</button><button data-op="*">×</button>
<button data-digit="7">7</button><button data-digit="8">8</button><button data-digit="9">9</button><button data-op="-">−</button>
<button data-digit="4">4</button><button data-digit="5">5</button><button data-digit="6">6</button><button data-op="+">+</button>
<button data-digit="1">1</button><button data-digit="2">2</button><button data-digit="3">3</button><button data-action="equals">=</button>
<button data-digit="0" class="zero">0</button><button data-digit=".">.</button>
</div></main><script src="script.js"></script>
</body></html>`,
      },
      {
        path: "style.css",
        content: `*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;padding:20px;background:#101426;color:#f5f7ff;font-family:system-ui,sans-serif}.calculator{width:min(100%,360px);padding:24px;border-radius:24px;background:#1b2238;box-shadow:0 20px 60px #0007}h1{font-size:1.4rem}output{display:block;overflow-wrap:anywhere;text-align:right;padding:20px 8px;margin-bottom:16px;border-radius:12px;background:#0c1120;font-size:2rem;min-height:76px}.keys{display:grid;grid-template-columns:repeat(4,1fr);gap:9px}button{min-height:54px;border:0;border-radius:12px;cursor:pointer;background:#303a57;color:white;font-size:1.1rem}button:focus-visible{outline:3px solid #b4a4ff}button[data-op],button[data-action=equals]{background:#7549ef}.zero{grid-column:span 2}`,
      },
      {
        path: "script.js",
        content: `const display=document.querySelector("#display");
let current="0",stored=null,operation=null,resetNext=false;
function show(){display.textContent=current}
function calculate(a,op,b){if(op==="+")return a+b;if(op==="-")return a-b;if(op==="*")return a*b;if(op==="/"){if(b===0)throw Error("Cannot divide by zero");return a/b}return b}
document.querySelector(".keys").addEventListener("click",event=>{
const button=event.target.closest("button");if(!button)return;
if(button.dataset.action==="clear"){current="0";stored=null;operation=null;resetNext=false}
else if(button.dataset.action==="delete"){current=current.length>1?current.slice(0,-1):"0"}
else if(button.dataset.digit!==undefined){const digit=button.dataset.digit;
if(resetNext){current=digit==="."?"0.":digit;resetNext=false}
else if(digit==="."&&current.includes("."))return;
else if(current==="0"&&digit!==".")current=digit;
else if(current.length<16)current+=digit}
else if(button.dataset.op){if(operation&&stored!==null&&!resetNext){try{current=String(calculate(stored,operation,Number(current)))}catch(error){current=error.message;stored=null;operation=null;show();return}}
stored=Number(current);operation=button.dataset.op;resetNext=true}
else if(button.dataset.action==="equals"&&operation&&stored!==null){try{current=String(calculate(stored,operation,Number(current)))}catch(error){current=error.message}stored=null;operation=null;resetNext=true}
show()});`,
      },
    ];
  }


  const outputRoot = path.resolve(projectRoot, "generated-apps");
  if (
    outputRoot === projectRoot ||
    !outputRoot.startsWith(projectRoot + path.sep)
  ) {
    throw new Error("Generated app directory failed the safety check.");
  }

  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const appDirectory = path.resolve(outputRoot, `app-${stamp}`);

  if (!approvalRequest) {
    throw new Error("App creation blocked: approval service unavailable.");
  }

  const approved = await approvalRequest({
    title: "Approve generated web app",
    description: "Review the generated HTML, CSS, and JavaScript before the app is created.",
    files: files.map(file => ({
      path: path.join("generated-apps", path.basename(appDirectory), file.path),
      before: "",
      after: file.content
    }))
  });

  if (!approved) {
    throw new Error("App creation rejected or approval expired. No files were written.");
  }

  fs.mkdirSync(outputRoot, { recursive: true });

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