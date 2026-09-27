import {
  describe,
  test,
  expect,
  beforeEach,
  afterEach
} from "vitest";

import fs from "fs";
import os from "os";
import path from "path";

import {
  saveTaskHistory,
  loadTaskHistory,
  TaskHistoryEntry
} from "../src/agent/taskHistory";

describe("Task History", () => {
  let projectPath: string;

  beforeEach(() => {
    projectPath =
      fs.mkdtempSync(
        path.join(
          os.tmpdir(),
          "ai-agent-history-"
        )
      );
  });

  afterEach(() => {
    if (fs.existsSync(projectPath)) {
      fs.rmSync(
        projectPath,
        {
          recursive: true,
          force: true
        }
      );
    }
  });

  test("saves and loads task history", () => {
    const entry: TaskHistoryEntry = {
      task: "Fix login bug",
      timestamp: new Date().toISOString(),
      success: true,
      changesMade: [
        "Updated login validation"
      ],
      result: "Login test passed"
    };

    saveTaskHistory(
      projectPath,
      entry
    );

    const history =
      loadTaskHistory(
        projectPath
      );

    expect(history).toHaveLength(1);

    expect(history[0].task).toBe(
      "Fix login bug"
    );

    expect(history[0].success).toBe(
      true
    );

    expect(
      history[0].changesMade
    ).toContain(
      "Updated login validation"
    );

    expect(history[0].result).toBe(
      "Login test passed"
    );
  });

  test("returns empty history when no history file exists", () => {
    const history =
      loadTaskHistory(
        projectPath
      );

    expect(history).toEqual([]);
  });

  test("preserves multiple task history entries", () => {
    const firstEntry: TaskHistoryEntry = {
      task: "First task",
      timestamp: new Date().toISOString(),
      success: true,
      changesMade: [],
      result: "First task completed"
    };

    const secondEntry: TaskHistoryEntry = {
      task: "Second task",
      timestamp: new Date().toISOString(),
      success: false,
      changesMade: [
        "Attempted code change"
      ],
      result: "Tests failed"
    };

    saveTaskHistory(
      projectPath,
      firstEntry
    );

    saveTaskHistory(
      projectPath,
      secondEntry
    );

    const history =
      loadTaskHistory(
        projectPath
      );

    expect(history).toHaveLength(2);

    expect(history[0].task).toBe(
      "First task"
    );

    expect(history[1].task).toBe(
      "Second task"
    );

    expect(history[1].success).toBe(
      false
    );
  });
});