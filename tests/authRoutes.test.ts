import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";

let temporaryDirectory: string;

vi.mock("../src/agent/agent", () => ({
  runAgent: vi.fn(),
}));

vi.mock("../src/server/workspaceManager", () => ({
  getUserWorkspace: vi.fn((userId: string) => `C:/test-workspaces/${userId}`),
}));

import app from "../src/server/server";
import { getSession } from "../src/auth/authSession";

beforeEach(() => {
  temporaryDirectory = fs.mkdtempSync(
    path.join(os.tmpdir(), "lorvya-auth-routes-"),
  );
  vi.stubEnv("AUTH_DATA_DIR", temporaryDirectory);
});

afterEach(() => {
  vi.unstubAllEnvs();

  if (temporaryDirectory && fs.existsSync(temporaryDirectory)) {
    fs.rmSync(temporaryDirectory, { recursive: true, force: true });
  }
});

describe("Authentication API routes", () => {
  const validUser = {
    name: "Route Test User",
    email: "route-test@example.com",
    password: "Password123!",
  };

  it("rejects signup when required fields are missing", async () => {
    const response = await request(app)
      .post("/api/auth/signup")
      .send({ email: validUser.email });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });

  it("rejects a name shorter than two characters", async () => {
    const response = await request(app)
      .post("/api/auth/signup")
      .send({ ...validUser, name: "A" });

    expect(response.status).toBe(400);
    expect(response.body.error).toBe(
      "Name must contain at least 2 characters.",
    );
  });

  it("rejects an invalid email address", async () => {
    const response = await request(app)
      .post("/api/auth/signup")
      .send({ ...validUser, email: "invalid-email" });

    expect(response.status).toBe(400);
    expect(response.body.error).toBe(
      "Please enter a valid email address.",
    );
  });

  it("rejects a password shorter than eight characters", async () => {
    const response = await request(app)
      .post("/api/auth/signup")
      .send({ ...validUser, password: "short" });

    expect(response.status).toBe(400);
    expect(response.body.error).toBe(
      "Password must contain at least 8 characters.",
    );
  });

  it("creates an account without returning the password hash", async () => {
    const response = await request(app)
      .post("/api/auth/signup")
      .send(validUser);

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.user.email).toBe(validUser.email);
    expect(response.body.user.passwordHash).toBeUndefined();
    expect(response.body.user.password).toBeUndefined();
  });

  it("rejects duplicate signup", async () => {
    await request(app).post("/api/auth/signup").send(validUser);

    const response = await request(app)
      .post("/api/auth/signup")
      .send(validUser);

    expect(response.status).toBe(409);
    expect(response.body.success).toBe(false);
  });

  it("logs in and returns a usable session token", async () => {
    await request(app).post("/api/auth/signup").send(validUser);

    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: validUser.email,
        password: validUser.password,
      });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(typeof response.body.token).toBe("string");
    expect(response.body.token.length).toBeGreaterThan(0);
    expect(response.body.user.passwordHash).toBeUndefined();
    expect(getSession(response.body.token)).toBeDefined();
  });

  it("rejects login with an incorrect password", async () => {
    await request(app).post("/api/auth/signup").send(validUser);

    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: validUser.email,
        password: "IncorrectPassword!",
      });

    expect(response.status).toBe(401);
    expect(response.body.error).toBe("Invalid email or password.");
  });

  it("rejects login when required fields are missing", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({ email: validUser.email });

    expect(response.status).toBe(400);
  });

  it("returns the authenticated user without sensitive fields", async () => {
    await request(app).post("/api/auth/signup").send(validUser);

    const login = await request(app)
      .post("/api/auth/login")
      .send({
        email: validUser.email,
        password: validUser.password,
      });

    const response = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${login.body.token}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.user.email).toBe(validUser.email);
    expect(response.body.user.passwordHash).toBeUndefined();
    expect(response.body.user.password).toBeUndefined();
  });

  it("rejects an unauthenticated request for the current user", async () => {
    const response = await request(app).get("/api/auth/me");

    expect(response.status).toBe(401);
  });

  it("logs out and invalidates the session token", async () => {
    await request(app).post("/api/auth/signup").send(validUser);

    const login = await request(app)
      .post("/api/auth/login")
      .send({
        email: validUser.email,
        password: validUser.password,
      });

    const token = login.body.token;

    const logout = await request(app)
      .post("/api/auth/logout")
      .set("Authorization", `Bearer ${token}`);

    expect(logout.status).toBe(200);
    expect(logout.body.success).toBe(true);
    expect(getSession(token)).toBeUndefined();

    const me = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${token}`);

    expect(me.status).toBe(401);
  });
});
