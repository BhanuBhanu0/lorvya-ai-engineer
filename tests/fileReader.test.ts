import { describe, it, expect } from "vitest";
import { readFile } from "../src/tools/fileReader";

describe("File Reader", () => {
  it("can read package.json", async () => {
    const content = await readFile(
      "F:\\Chrome\\files\\AI-Software-Engineer",
      "package.json"
    );

    console.log("\n=== FILE READER TEST ===");
    console.log(content);

    expect(content).toBeDefined();
    expect(content.length).toBeGreaterThan(0);
  });
});