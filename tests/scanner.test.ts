import { describe, expect, test } from "vitest";
import { scanProject } from "../src/tools/projectScanner";

describe("Project Scanner", () => {
  test("can scan the AI Software Engineer project", () => {
    const projectPath = "F:/Chrome/files/AI-Software-Engineer";

    const files = scanProject(projectPath);

    console.log("\n=== PROJECT SCANNER ===");
    console.log(`Found ${files.length} items.`);

    for (const file of files) {
      console.log(`${file.type}: ${file.path}`);
    }

    expect(files.length).toBeGreaterThan(0);
  });
});