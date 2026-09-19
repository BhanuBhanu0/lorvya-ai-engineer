import { describe, expect, test } from "vitest";
import {
  analyzeCode,
  analyzeCodeFile,
} from "../src/tools/codeAnalyzer";

describe("Code Analyzer", () => {
  test("can analyze a TypeScript source file", () => {
    const result = analyzeCodeFile(
      "src/agent/agent.ts"
    );

    expect(result.file).toContain("src");
    expect(result.lines).toBeGreaterThan(0);
    expect(result.characters).toBeGreaterThan(0);
    expect(result.functions).toBeGreaterThan(0);
    expect(result.imports).toBeGreaterThan(0);
    expect(result.classes).toBeGreaterThanOrEqual(0);
    expect(result.exports).toBeGreaterThan(0);
    expect(result.interfaces).toBeGreaterThanOrEqual(0);
    expect(result.typeAliases).toBeGreaterThanOrEqual(0);
    expect(result.asyncFunctions).toBeGreaterThanOrEqual(0);
    expect(result.comments).toBeGreaterThanOrEqual(0);
  });

  test("detects TypeScript structure", () => {
    const source = `
      import fs from "fs";

      interface User {
        name: string;
      }

      type UserId = string;

      export async function loadUser(): Promise<User> {
        // Load the user.
        return { name: "Bhanu" };
      }

      export class UserService {}
    `;

    const result = analyzeCode(
      source,
      "sample.ts"
    );

    expect(result.imports).toBe(1);
    expect(result.interfaces).toBe(1);
    expect(result.typeAliases).toBe(1);
    expect(result.exports).toBe(2);
    expect(result.classes).toBe(1);
    expect(result.functions).toBe(1);
    expect(result.asyncFunctions).toBe(1);
    expect(result.comments).toBe(1);
  });
});
