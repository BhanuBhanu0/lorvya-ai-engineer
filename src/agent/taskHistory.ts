import fs from "fs";
import path from "path";

export interface TaskHistoryEntry {
  task: string;
  timestamp: string;
  success: boolean;
  changesMade: string[];
  result: string;
}

const HISTORY_FILE = ".agent-history.json";

export function saveTaskHistory(
  projectPath: string,
  entry: TaskHistoryEntry
): void {
  const historyPath =
    path.join(
      projectPath,
      HISTORY_FILE
    );

  let history: TaskHistoryEntry[] = [];

  if (fs.existsSync(historyPath)) {
    try {
      const content =
        fs.readFileSync(
          historyPath,
          "utf-8"
        );

      history =
        JSON.parse(content);
    } catch {
      history = [];
    }
  }

  history.push(entry);

  fs.writeFileSync(
    historyPath,
    JSON.stringify(history, null, 2),
    "utf-8"
  );
}

export function loadTaskHistory(
  projectPath: string
): TaskHistoryEntry[] {
  const historyPath =
    path.join(
      projectPath,
      HISTORY_FILE
    );

  if (!fs.existsSync(historyPath)) {
    return [];
  }

  try {
    const content =
      fs.readFileSync(
        historyPath,
        "utf-8"
      );

    return JSON.parse(content);
  } catch {
    return [];
  }
}

export function recordTaskHistory(
  projectPath: string,
  task: string,
  success: boolean,
  changesMade: string[],
  result: string
): void {
  saveTaskHistory(
    projectPath,
    {
      task,
      timestamp: new Date().toISOString(),
      success,
      changesMade: [...changesMade],
      result
    }
  );
}