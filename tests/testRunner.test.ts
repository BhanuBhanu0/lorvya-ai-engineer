import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("../src/tools/commandRunner", () => ({
  runCommand: vi.fn(),
}));

import { runCommand } from "../src/tools/commandRunner";
import { runTests } from "../src/tools/testRunner";

describe("Test Runner", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("returns success when unit tests pass", async () => {
    vi.mocked(runCommand).mockResolvedValue("All tests passed");

    const result = JSON.parse(
      await runTests("C:/approved/workspaces/test-project"),
    );

    expect(runCommand).toHaveBeenCalledWith(
      "npm run test:unit",
      "C:/approved/workspaces/test-project",
    );
    expect(result.success).toBe(true);
    expect(result.stdout).toBe("All tests passed");
    expect(result.exitCode).toBe(0);
  });

  it("returns an error when unit tests fail", async () => {
    vi.mocked(runCommand).mockRejectedValue(
      new Error("No package.json found"),
    );

    const result = JSON.parse(
      await runTests("C:/approved/workspaces/test-project"),
    );

    expect(result.success).toBe(false);
    expect(result.stderr).toBe("No package.json found");
    expect(result.exitCode).toBe(1);
  });
});
