
import { afterEach, describe, expect, it, vi } from "vitest";
import request from "supertest";

vi.mock("../src/agent/agent", () => ({
  runAgent: vi.fn().mockResolvedValue("Agent test result"),
}));

vi.mock("../src/server/workspaceManager", () => ({
  getUserWorkspace: vi.fn((userId: string) =>
    `C:/test-workspaces/${userId}`
  ),
}));

import app from "../src/server/server";
import { runAgent } from "../src/agent/agent";
import { getUserWorkspace } from "../src/server/workspaceManager";
import { createSession, deleteSession } from "../src/auth/authSession";

describe("Real API server", () => {
  const tokens: string[] = [];

  afterEach(() => {
    vi.clearAllMocks();

    for (const token of tokens.splice(0)) {
      deleteSession(token);
    }
  });

  it("returns a healthy status", async () => {
    const response = await request(app).get("/api/health");

    expect(response.status).toBe(200);
    expect(response.body.status).toBe("ok");
  });

  it("rejects an unauthenticated agent request", async () => {
    const response = await request(app)
      .post("/api/agent")
      .send({ task: "Analyze the project." });

    expect(response.status).toBe(401);
    expect(runAgent).not.toHaveBeenCalled();
  });

  it("rejects an invalid session token", async () => {
    const response = await request(app)
      .post("/api/agent")
      .set("Authorization", "Bearer invalid-token")
      .send({ task: "Analyze the project." });

    expect(response.status).toBe(401);
    expect(runAgent).not.toHaveBeenCalled();
  });

  it("rejects an empty task for an authenticated user", async () => {
    const userId = "11111111-1111-4111-8111-111111111111";
    const token = createSession(userId);
    tokens.push(token);

    const response = await request(app)
      .post("/api/agent")
      .set("Authorization", `Bearer ${token}`)
      .send({ task: "   " });

    expect(response.status).toBe(400);
    expect(runAgent).not.toHaveBeenCalled();
  });

  it("uses the authenticated user's workspace, not a client-supplied path", async () => {
    const userId = "22222222-2222-4222-8222-222222222222";
    const token = createSession(userId);
    tokens.push(token);

    const response = await request(app)
      .post("/api/agent")
      .set("Authorization", `Bearer ${token}`)
      .send({
        task: "Analyze the project.",
        projectPath: "C:/another-users-private-files",
      });

    expect(response.status).toBe(200);
    expect(getUserWorkspace).toHaveBeenCalledWith(userId);
    expect(runAgent).toHaveBeenCalledWith(
      "Analyze the project.",
      `C:/test-workspaces/${userId}`,
      [],
      expect.any(Function)
    );
  });

  it("assigns separate workspaces to different authenticated users", async () => {
    const userA = "33333333-3333-4333-8333-333333333333";
    const userB = "44444444-4444-4444-8444-444444444444";

    const tokenA = createSession(userA);
    const tokenB = createSession(userB);
    tokens.push(tokenA, tokenB);

    await request(app)
      .post("/api/agent")
      .set("Authorization", `Bearer ${tokenA}`)
      .send({ task: "Analyze project A." });

    await request(app)
      .post("/api/agent")
      .set("Authorization", `Bearer ${tokenB}`)
      .send({ task: "Analyze project B." });

    expect(getUserWorkspace).toHaveBeenNthCalledWith(1, userA);
    expect(getUserWorkspace).toHaveBeenNthCalledWith(2, userB);
  });

  it("rejects an unauthenticated preview request", async () => {
    const response = await request(app)
      .get("/api/preview/app-2026-10-28T13-58-54-975Z/index.html");

    expect(response.status).toBe(401);
  });
});
