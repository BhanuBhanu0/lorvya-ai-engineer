import { describe, test, expect } from "vitest";
import fs from "fs";
import path from "path";

import {
  createAgentContext
} from "../src/agent/agentContext";

import {
  saveAgentMemory,
  loadAgentMemory
} from "../src/agent/agentMemory";

describe("Agent Memory Persistence", () => {
  const projectPath = process.cwd();

  const memoryPath =
    path.join(
      projectPath,
      ".agent-memory.json"
    );

  test("persists memory between separate agent contexts", () => {
    if (fs.existsSync(memoryPath)) {
      fs.unlinkSync(memoryPath);
    }

    // First agent run
    const firstContext =
      createAgentContext(
        "First agent run",
        projectPath
      );

    firstContext.observations.push(
      "First run discovered project structure"
    );

    firstContext.decisionsMade.push(
      "First run decided to inspect source files"
    );

    firstContext.knownIssues.push(
      "First run found a test issue"
    );

    firstContext.changesMade.push(
      "First run changed agent logic"
    );

    saveAgentMemory(firstContext);

    // Second agent run
    const secondContext =
      createAgentContext(
        "Second agent run",
        projectPath
      );

    const previousMemory =
      loadAgentMemory(
        secondContext.projectPath
      );

    secondContext.observations.push(
      ...(previousMemory.observations ?? [])
    );

    secondContext.decisionsMade.push(
      ...(previousMemory.decisionsMade ?? [])
    );

    secondContext.knownIssues.push(
      ...(previousMemory.knownIssues ?? [])
    );

    secondContext.changesMade.push(
      ...(previousMemory.changesMade ?? [])
    );

    expect(
      secondContext.observations
    ).toContain(
      "First run discovered project structure"
    );

    expect(
      secondContext.decisionsMade
    ).toContain(
      "First run decided to inspect source files"
    );

    expect(
      secondContext.knownIssues
    ).toContain(
      "First run found a test issue"
    );

    expect(
      secondContext.changesMade
    ).toContain(
      "First run changed agent logic"
    );

    // Clean up runtime memory file
    if (fs.existsSync(memoryPath)) {
      fs.unlinkSync(memoryPath);
    }
  });
});