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
  saveAgentMemory,
  loadAgentMemory
} from "../src/agent/agentMemory";

import {
  createAgentContext
} from "../src/agent/agentContext";

describe("Agent Memory", () => {
  let projectPath: string;
  let memoryPath: string;

  beforeEach(() => {
    projectPath =
      fs.mkdtempSync(
        path.join(
          os.tmpdir(),
          "ai-agent-memory-"
        )
      );

    memoryPath =
      path.join(
        projectPath,
        ".agent-memory.json"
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

  test("saves and loads agent memory", () => {
    const context =
      createAgentContext(
        "Test memory",
        projectPath
      );

    context.observations.push(
      "Memory observation"
    );

    context.decisionsMade.push(
      "Memory decision"
    );

    context.knownIssues.push(
      "Memory issue"
    );

    context.changesMade.push(
      "Memory change"
    );

    saveAgentMemory(context);

    const memory =
      loadAgentMemory(projectPath);

    expect(memory.observations).toContain(
      "Memory observation"
    );

    expect(memory.decisionsMade).toContain(
      "Memory decision"
    );

    expect(memory.knownIssues).toContain(
      "Memory issue"
    );

    expect(memory.changesMade).toContain(
      "Memory change"
    );

    expect(
      fs.existsSync(memoryPath)
    ).toBe(true);
  });

  test("returns empty memory when no memory file exists", () => {
    const memory =
      loadAgentMemory(projectPath);

    expect(memory).toEqual({});
  });
});