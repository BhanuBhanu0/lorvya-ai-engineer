import { describe, it, expect, vi } from "vitest";
import { createTask } from "../src/agent/task";

const createLocalPlanMock = vi.fn();

vi.mock("../src/agent/localPlanner", () => ({
  createLocalPlan: createLocalPlanMock
}));

describe("Model Manager Integration", () => {
  it("uses the selected model manager to create an agent plan", async () => {
    createLocalPlanMock.mockReturnValue([
      {
        step: 1,
        description: "Inspect the project structure."
      }
    ]);

    const { askAI } =
      await import("../src/ai/modelManager.js");

    const task =
      createTask("Analyze the project");

    const result =
      await askAI("local", task);

    expect(createLocalPlanMock)
      .toHaveBeenCalledTimes(1);

    expect(result).toHaveLength(1);

    expect(result[0]).toEqual({
      step: 1,
      description: "Inspect the project structure."
    });
  });
});
