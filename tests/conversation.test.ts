import { describe, expect, it } from "vitest";
import { getBasicReply } from "../src/agent/conversation";

describe("LORVYA basic conversation", () => {
  it.each([
    ["hi", "Hello!"],
    ["Hello LORVYA!", "Hello!"],
    ["good morning", "Hello!"]
  ])("responds to greeting: %s", (message, expected) => {
    expect(getBasicReply(message)).toContain(expected);
  });

  it("answers how are you", () => {
    expect(getBasicReply("How are you?")).toContain("ready to help");
  });

  it("explains its identity", () => {
    expect(getBasicReply("Who are you?")).toContain("LORVYA");
  });

  it("responds to thanks", () => {
    expect(getBasicReply("Thank you")).toContain("You're welcome");
  });

  it("returns help information", () => {
    expect(getBasicReply("What can you do?")).toContain("inspect project files");
  });

  it("does not intercept engineering tasks", () => {
    expect(getBasicReply("Hi, inspect my project and run tests")).toBeUndefined();
    expect(getBasicReply("Fix the login bug")).toBeUndefined();
  });

  it("ignores empty messages", () => {
    expect(getBasicReply("   ")).toBeUndefined();
  });
});
