import { describe, it, expect } from "vitest";
import { runCommand } from "../src/tools/commandRunner";

describe("Command Runner", () => {
  it("can run a simple command", async () => {
    const projectPath =
      "F:\\Chrome\\files\\AI-Software-Engineer";

    const result = await runCommand(
      "node --version",
      projectPath
    );

    console.log("\n=== COMMAND RUNNER TEST ===");
    console.log(result);

    expect(result).toMatch(/^v\d+/);
  });
});