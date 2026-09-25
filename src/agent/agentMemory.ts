import fs from "fs";
import path from "path";
import { AgentContext } from "./agentContext";

const MEMORY_FILE = ".agent-memory.json";

export function saveAgentMemory(
  context: AgentContext
): void {
  const memoryPath =
    path.join(
      context.projectPath,
      MEMORY_FILE
    );

  const memory = {
    observations: context.observations,
    decisionsMade: context.decisionsMade,
    knownIssues: context.knownIssues,
    changesMade: context.changesMade
  };

  fs.writeFileSync(
    memoryPath,
    JSON.stringify(memory, null, 2),
    "utf-8"
  );
}

export function loadAgentMemory(
  projectPath: string
): Partial<AgentContext> {
  const memoryPath =
    path.join(
      projectPath,
      MEMORY_FILE
    );

  if (!fs.existsSync(memoryPath)) {
    return {};
  }

  try {
    const content =
      fs.readFileSync(
        memoryPath,
        "utf-8"
      );

    return JSON.parse(content);
  } catch {
    return {};
  }
}