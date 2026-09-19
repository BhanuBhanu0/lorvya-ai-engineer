import {
  describe,
  it,
  expect,
  vi
} from "vitest";

import {
  askAI
} from "../src/ai/modelManager";

import {
  createTask
} from "../src/agent/task";

vi.mock("../src/agent/aiPlanner", () => ({
  createAIPlan: vi.fn()
}));

import {
  createAIPlan
} from "../src/agent/aiPlanner";

describe("AI Model Manager", () => {

  const task =
    createTask("Analyze the project");

  it("uses the local planner when local is selected", async () => {

    const result =
      await askAI(
        "local",
        task
      );

    expect(result).toHaveLength(6);

    expect(result[0].step)
      .toBe(1);

    expect(result[0].description)
      .toBe(
        "Inspect the project structure."
      );
  });

  it("uses Gemini planner when Gemini is selected", async () => {

    vi.mocked(createAIPlan)
      .mockResolvedValue(
        `1. Inspect the project.
2. Read the relevant files.
3. Analyze the code.
4. Make the required changes.
5. Run the tests.`
      );

    const result =
      await askAI(
        "gemini",
        task
      );

    expect(createAIPlan)
      .toHaveBeenCalledTimes(1);

    expect(createAIPlan)
      .toHaveBeenCalledWith(task);

    expect(result)
      .toHaveLength(5);

    expect(result[0])
      .toEqual({
        step: 1,
        description:
          "Inspect the project."
      });

    expect(result[4])
      .toEqual({
        step: 5,
        description:
          "Run the tests."
      });
  });
});
