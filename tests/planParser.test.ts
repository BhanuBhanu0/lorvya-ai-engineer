import {
  describe,
  it,
  expect
} from "vitest";

import {
  parsePlan
} from "../src/agent/planParser";

describe("Plan Parser", () => {

  it("parses a numbered six-step plan", () => {

    const planText = `
1. Inspect the project structure.
2. Read the relevant source files.
3. Analyze the code.
4. Make the required code changes.
5. Run tests and check for errors.
6. Report what was completed.
`;

    const plan =
      parsePlan(planText);

    expect(plan).toHaveLength(6);

    expect(
      plan.map((step) => step.step)
    ).toEqual([
      1,
      2,
      3,
      4,
      5,
      6
    ]);
  });


  it("supports both period and parenthesis numbering", () => {

    const planText = `
1) Inspect the project.
2. Read the source files.
3) Analyze the code.
`;

    const plan =
      parsePlan(planText);

    expect(plan).toHaveLength(3);

    expect(
      plan[0].description
    ).toBe("Inspect the project.");

    expect(
      plan[1].description
    ).toBe("Read the source files.");

    expect(
      plan[2].description
    ).toBe("Analyze the code.");
  });


  it("ignores non-numbered lines", () => {

    const planText = `
Here is the plan:

1. Inspect the project.
This line should be ignored.
2. Read the source files.
`;

    const plan =
      parsePlan(planText);

    expect(plan).toHaveLength(2);

    expect(
      plan.map((step) => step.description)
    ).toEqual([
      "Inspect the project.",
      "Read the source files."
    ]);
  });


  it("throws an error when no valid steps exist", () => {

    const planText = `
This is not a numbered plan.
No actionable steps are provided.
`;

    expect(() => {
      parsePlan(planText);
    }).toThrow(
      "Could not parse the AI-generated plan."
    );
  });

  it("rejects duplicate step numbers", () => {
    const planText = `
1. Inspect the project.
1. Read the source files.
3. Run tests.
`;

    expect(() => parsePlan(planText)).toThrow(
      "Plan steps must be numbered consecutively starting at 1."
    );
  });

  it("rejects numbered steps with empty descriptions", () => {
    const planText = `
1. Inspect the project.
2.
`;

    expect(() => parsePlan(planText)).toThrow(
      "Plan steps must have non-empty descriptions."
    );
  });

});
