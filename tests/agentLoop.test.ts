import { describe, test, expect } from "vitest";
import fs from "fs";
import path from "path";

import {
  saveAgentMemory,
  loadAgentMemory
} from "../src/agent/agentMemory";

import {
  createAgentContext
} from "../src/agent/agentContext";

describe("Agent Memory", () => {
  const projectPath = process.cwd();

  const memoryPath =
    path.join(
      projectPath,
      ".agent-memory.json"
    );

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

    if (fs.existsSync(memoryPath)) {
      fs.unlinkSync(memoryPath);
    }
  });

  test("returns empty memory when no memory file exists", () => {
    if (fs.existsSync(memoryPath)) {
      fs.unlinkSync(memoryPath);
    }

    const memory =
      loadAgentMemory(projectPath);

    expect(memory).toEqual({});
  });
});