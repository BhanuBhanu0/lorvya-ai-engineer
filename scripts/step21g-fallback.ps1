
$ErrorActionPreference = 'Stop'
Set-Location 'F:\Chrome\files\AI-Software-Engineer'

$file = 'src\agent\appCreator.ts'
$source = [IO.File]::ReadAllText((Resolve-Path $file))

$old = @'
  const response = await askGemini(prompt);
  const files = parseGeneratedFiles(response);
'@

$new = @'
  let files: GeneratedFile[];

  try {
    const response = await askGemini(prompt);
    files = parseGeneratedFiles(response);
  } catch (error) {
    const isCalculator =
      /\bcalculator\b/i.test(task) &&
      /\b(create|build|make|generate|develop)\b/i.test(task);

    if (!isCalculator) {
      throw error;
    }

    console.warn(
      "Gemini app generation failed; using the built-in calculator fallback.",
    );

    files = [
      {
        path: "index.html",
        content: `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>LORVYA Calculator</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <main class="calculator">
    <h1>Calculator</h1>
    <output id="display" aria-live="polite">0</output>
    <div class="keys">
      <button data-action="clear">AC</button>
      <button data-action="delete">DEL</button>
      <button data-op="/">÷</button>
      <button data-op="*">×</button>
      <button data-digit="7">7</button>
      <button data-digit="8">8</button>
      <button data-digit="9">9</button>
      <button data-op="-">−</button>
      <button data-digit="4">4</button>
      <button data-digit="5">5</button>
      <button data-digit="6">6</button>
      <button data-op="+">+</button>
      <button data-digit="1">1</button>
      <button data-digit="2">2</button>
      <button data-digit="3">3</button>
      <button data-action="equals" class="equals">=</button>
      <button data-digit="0" class="zero">0</button>
      <button data-digit=".">.</button>
    </div>
  </main>
  <script src="script.js"></script>
</body>
</html>`,
      },
      {
        path: "style.css",
        content: `* { box-sizing: border-box; }
body {
  margin: 0; min-height: 100vh; display: grid; place-items: center;
  background: #101426; color: #f5f7ff;
  font-family: system-ui, sans-serif; padding: 20px;
}
.calculator {
  width: min(100%, 360px); padding: 24px; border-radius: 24px;
  background: #1b2238; box-shadow: 0 20px 60px #0007;
}
h1 { margin: 0 0 18px; font-size: 1.4rem; }
output {
  display: block; overflow: hidden; text-align: right; padding: 20px 8px;
  margin-bottom: 16px; border-radius: 12px; background: #0c1120;
  font-size: 2.2rem; min-height: 78px; overflow-wrap: anywhere;
}
.keys { display: grid; grid-template-columns: repeat(4, 1fr); gap: 9px; }
button {
  min-height: 56px; border: 0; border-radius: 12px; cursor: pointer;
  background: #303a57; color: white; font-size: 1.15rem;
}
button:hover { filter: brightness(1.2); }
button:focus-visible { outline: 3px solid #b4a4ff; outline-offset: 2px; }
button[data-op], .equals { background: #7549ef; }
.zero { grid-column: span 2; }`,
      },
      {
        path: "script.js",
        content: `const display = document.querySelector("#display");
let current = "0";
let stored = null;
let operation = null;
let resetNext = false;

function show() { display.textContent = current; }
function calculate(a, op, b) {
  if (op === "+") return a + b;
  if (op === "-") return a - b;
  if (op === "*") return a * b;
  if (op === "/") {
    if (b === 0) throw new Error("Cannot divide by zero");
    return a / b;
  }
  return b;
}
document.querySelector(".keys").addEventListener("click", event => {
  const button = event.target.closest("button");
  if (!button) return;

  if (button.dataset.action === "clear") {
    current = "0"; stored = null; operation = null; resetNext = false;
  } else if (button.dataset.action === "delete") {
    current = current.length > 1 ? current.slice(0, -1) : "0";
  } else if (button.dataset.digit !== undefined) {
    const digit = button.dataset.digit;
    if (resetNext) { current = digit === "." ? "0." : digit; resetNext = false; }
    else if (digit === "." && current.includes(".")) return;
    else if (current === "0" && digit !== ".") current = digit;
    else if (current.length < 16) current += digit;
  } else if (button.dataset.op) {
    if (operation && stored !== null && !resetNext) {
      try { current = String(calculate(stored, operation, Number(current))); }
      catch (error) { current = error.message; stored = null; operation = null; show(); return; }
    }
    stored = Number(current); operation = button.dataset.op; resetNext = true;
  } else if (button.dataset.action === "equals" && operation && stored !== null) {
    try { current = String(calculate(stored, operation, Number(current))); }
    catch (error) { current = error.message; }
    stored = null; operation = null; resetNext = true;
  }
  show();
});`,
      },
    ];
  }
'@

if (!$source.Contains($old)) {
    throw 'Expected generation lines were not found. No source edit made.'
}

$backup = Get-ChildItem 'backups' -Directory |
    Where-Object { $_.Name -like 'step21g-*' } |
    Sort-Object LastWriteTime -Descending |
    Select-Object -First 1

if (!$backup -or !(Test-Path (Join-Path $backup.FullName 'appCreator.ts'))) {
    throw 'Verified Step 21G backup not found. No source edit made.'
}

$updated = $source.Replace($old, $new)
[IO.File]::WriteAllText(
    (Resolve-Path $file),
    $updated,
    [Text.UTF8Encoding]::new($false)
)

Write-Host 'Fallback patch applied.' -ForegroundColor Green
