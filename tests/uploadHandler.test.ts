import fs from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";

const { testWorkspace } = vi.hoisted(() => ({
  testWorkspace: ".test-upload-workspace",
}));

vi.mock("../src/server/workspaceManager", () => ({
  getUserWorkspace: vi.fn(() => testWorkspace),
}));

import app from "../src/server/server";
import { createSession, deleteSession } from "../src/auth/authSession";

describe("Project file uploads", () => {
  const tokens: string[] = [];
  const workspace = path.resolve(testWorkspace);

  beforeEach(() => {
    fs.rmSync(workspace, { recursive: true, force: true });
    fs.mkdirSync(workspace, { recursive: true });
  });

  afterEach(() => {
    for (const token of tokens.splice(0)) {
      deleteSession(token);
    }

    fs.rmSync(workspace, { recursive: true, force: true });
  });

  function authenticatedRequest() {
    const userId = "55555555-5555-4555-8555-555555555555";
    const token = createSession(userId);
    tokens.push(token);

    return request(app)
      .post("/api/upload")
      .set("Authorization", `Bearer ${token}`);
  }

  it("rejects unauthenticated uploads", async () => {
    const response = await request(app)
      .post("/api/upload")
      .attach("files", Buffer.from("hello"), "hello.txt");

    expect(response.status).toBe(401);
  });

  it("uploads an allowed file into the workspace", async () => {
    const response = await authenticatedRequest()
      .attach("files", Buffer.from("hello world"), "hello.txt");

    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      success: true,
      files: ["hello.txt"],
    });
    expect(fs.readFileSync(path.join(workspace, "hello.txt"), "utf8"))
      .toBe("hello world");
  });

  it("uses a unique filename when the original filename already exists", async () => {
    fs.writeFileSync(path.join(workspace, "hello.txt"), "original content");

    const response = await authenticatedRequest()
      .attach("files", Buffer.from("new content"), "hello.txt");

    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      success: true,
      files: ["hello (2).txt"],
    });
    expect(fs.readFileSync(path.join(workspace, "hello.txt"), "utf8"))
      .toBe("original content");
    expect(fs.readFileSync(path.join(workspace, "hello (2).txt"), "utf8"))
      .toBe("new content");
  });

  it("assigns unique names to duplicate filenames in one upload batch", async () => {
    const response = await authenticatedRequest()
      .attach("files", Buffer.from("first file"), "hello.txt")
      .attach("files", Buffer.from("second file"), "hello.txt");

    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      success: true,
      files: ["hello.txt", "hello (2).txt"],
    });
    expect(fs.readFileSync(path.join(workspace, "hello.txt"), "utf8"))
      .toBe("first file");
    expect(fs.readFileSync(path.join(workspace, "hello (2).txt"), "utf8"))
      .toBe("second file");
  });
  it("avoids case-insensitive filename collisions", async () => {
    fs.writeFileSync(path.join(workspace, "Hello.txt"), "original content");

    const response = await authenticatedRequest()
      .attach("files", Buffer.from("new content"), "hello.txt");

    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      success: true,
      files: ["hello (2).txt"],
    });
    expect(fs.readFileSync(path.join(workspace, "Hello.txt"), "utf8"))
      .toBe("original content");
    expect(fs.readFileSync(path.join(workspace, "hello (2).txt"), "utf8"))
      .toBe("new content");
  });
  it("rejects blocked executable file types", async () => {
    const response = await authenticatedRequest()
      .attach("files", Buffer.from("not a real executable"), "program.exe");

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });

  it("rejects an upload destination that is a symbolic link outside the workspace", async () => {
    const externalDirectory = fs.mkdtempSync(
      path.join(workspace, "..", "upload-external-"),
    );

    const externalFile = path.join(externalDirectory, "payload.txt");
    fs.writeFileSync(externalFile, "original external content");

    const linkPath = path.join(workspace, "linked.txt");

    try {
      fs.symlinkSync(externalDirectory, linkPath, "junction");
    } catch (error) {
      fs.rmSync(externalDirectory, { recursive: true, force: true });

      if (
        process.platform === "win32" &&
        (error as NodeJS.ErrnoException).code === "EPERM"
      ) {
        console.warn("Junction creation is not permitted; test skipped.");
        return;
      }

      throw error;
    }

    try {
      const response = await authenticatedRequest()
        .attach("files", Buffer.from("malicious replacement"), "linked.txt");

      expect([400, 409]).toContain(response.status);
      expect(fs.readFileSync(externalFile, "utf8")).toBe(
        "original external content",
      );
    } finally {
      fs.rmSync(externalDirectory, { recursive: true, force: true });
    }
  });
  it("rolls back files created earlier when a later write fails", async () => {
    const existingFile = path.join(workspace, "keep.txt");
    fs.writeFileSync(existingFile, "preserve this content");

    const originalWriteFileSync = fs.writeFileSync;
    const writeSpy = vi.spyOn(fs, "writeFileSync");
    let uploadWrites = 0;

    writeSpy.mockImplementation((...args: Parameters<typeof fs.writeFileSync>) => {
      const target = args[0];

      if (
        typeof target === "string" &&
        path.dirname(path.resolve(target)) === workspace
      ) {
        uploadWrites++;

        if (uploadWrites === 2) {
          const error = new Error("Simulated write failure") as NodeJS.ErrnoException;
          error.code = "EIO";
          throw error;
        }
      }

      return originalWriteFileSync(...args);
    });

    try {
      const response = await authenticatedRequest()
        .attach("files", Buffer.from("first file"), "first.txt")
        .attach("files", Buffer.from("second file"), "second.txt");

      expect(response.status).toBe(500);
      expect(fs.existsSync(path.join(workspace, "first.txt"))).toBe(false);
      expect(fs.readFileSync(existingFile, "utf8")).toBe("preserve this content");
    } finally {
      writeSpy.mockRestore();
    }
  });
  it("rejects an upload with no files", async () => {
    const response = await authenticatedRequest();

    expect(response.status).toBe(400);
  });
});
