import {
  describe,
  it,
  expect
} from "vitest";

import express from "express";
import request from "supertest";

import { runAgent } from "../src/agent/agent";

const app = express();

app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    service: "AI Software Engineer"
  });
});

app.post("/api/agent", async (req, res) => {
  try {
    const { task, projectPath } = req.body;

    if (
      typeof task !== "string" ||
      typeof projectPath !== "string"
    ) {
      return res.status(400).json({
        error:
          "task and projectPath must both be strings."
      });
    }

    const result = await runAgent(
      task,
      projectPath
    );

    return res.json({
      success: true,
      result
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Unknown server error.";

    return res.status(500).json({
      success: false,
      error: message
    });
  }
});

describe("API server", () => {
  it("returns a healthy status", async () => {
    const response = await request(app)
      .get("/api/health");

    expect(response.status).toBe(200);
    expect(response.body.status).toBe("ok");
  });

  it("rejects an invalid agent request", async () => {
    const response = await request(app)
      .post("/api/agent")
      .send({
        task: "Analyze the project."
      });

    expect(response.status).toBe(400);
    expect(response.body.error).toBe(
      "task and projectPath must both be strings."
    );
  });
});