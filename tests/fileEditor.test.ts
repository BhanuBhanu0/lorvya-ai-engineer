import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";
import { writeFile } from "../src/tools/fileEditor";

describe("File Editor", () => {
  it("can create and write a file", () => {
    const projectPath =
      "F:\\Chrome\\files\\AI-Software-Engineer";

    const filePath = "tests/editor-test.txt";

    const content =
      "AI Software Engineer File Editor is working.";

    const result = writeFile(
      projectPath,
      filePath,
      content
    );

    console.log("\n=== FILE EDITOR TEST ===");
    console.log(result);

    const fullPath = path.join(
      projectPath,
      filePath
    );

    expect(fs.existsSync(fullPath)).toBe(true);

    const savedContent =
      fs.readFileSync(fullPath, "utf-8");

    expect(savedContent).toBe(content);
  });
});