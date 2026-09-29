import { describe, it, expect } from "vitest";
import { executeTool } from "../src/agent/toolExecutor";

const projectPath =
  "F:\\Chrome\\files\\AI-Software-Engineer";

describe("Tool Executor - Safety", () => {

  it("rejects file access outside the project directory", async () => {

    await expect(
      executeTool(
        "fileReader",
        projectPath,
        "..\\package.json"
      )
    ).rejects.toThrow(
      "File access outside the project directory is not allowed."
    );

  });

  it("rejects unknown tools", async () => {

    await expect(
      executeTool(
        "unknownTool",
        projectPath
      )
    ).rejects.toThrow(
      "Unknown tool: unknownTool"
    );

  });

});