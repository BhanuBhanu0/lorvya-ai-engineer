import {
  describe,
  it,
  expect
} from "vitest";

import {
  createPlan
} from "../src/agent/planner";

import {
  createTask
} from "../src/agent/task";

describe("Planner", () => {

  it("creates a six-step software engineering plan", () => {

    const task = createTask(
      "Add a new authentication feature"
    );

    const plan =
      createPlan(task);

    expect(plan).toHaveLength(6);

    expect(plan.map(
      (step) => step.step
    )).toEqual([
      1,
      2,
      3,
      4,
      5,
      6
    ]);
  });


  it("includes actionable descriptions for every step", () => {

    const task = createTask(
      "Improve the login system"
    );

    const plan =
      createPlan(task);

    for (const step of plan) {
      expect(step.description).toBeTruthy();
      expect(
        step.description.trim().length
      ).toBeGreaterThan(0);
    }
  });


  it("includes the user's goal in the analysis step", () => {

    const task = createTask(
      "Add database error handling"
    );

    const plan =
      createPlan(task);

    expect(
      plan[2].description
    ).toContain(
      "Add database error handling"
    );
  });

});