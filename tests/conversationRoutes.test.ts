import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import request from "supertest";

const testDataDirectory = fs.mkdtempSync(
  path.join(os.tmpdir(), "lorvya-conversation-routes-")
);
process.env.AUTH_DATA_DIR = testDataDirectory;

import app from "../src/server/server";
import { createSession, deleteSession } from "../src/auth/authSession";

const userA = "11111111-1111-4111-8111-111111111111";
const userB = "22222222-2222-4222-8222-222222222222";

let tokenA: string;
let tokenB: string;

describe("Conversation API routes", () => {
  beforeAll(() => {
    tokenA = createSession(userA);
    tokenB = createSession(userB);
  });

  beforeEach(() => {
    const conversationsFile = path.join(testDataDirectory, "conversations.json");
    if (fs.existsSync(conversationsFile)) {
      fs.rmSync(conversationsFile);
    }
  });

  afterAll(() => {
    deleteSession(tokenA);
    deleteSession(tokenB);
    fs.rmSync(testDataDirectory, { recursive: true, force: true });
  });

  it("requires authentication to list conversations", async () => {
    const response = await request(app).get("/api/conversations");
    expect(response.status).toBe(401);
  });

  it("creates, lists, and loads a conversation for its owner", async () => {
    const messages = [
      { role: "user", content: "Build a website" },
      { role: "assistant", content: "Let's plan it." },
    ];

    const created = await request(app)
      .post("/api/conversations")
      .set("Authorization", `Bearer ${tokenA}`)
      .send({ messages });

    expect(created.status).toBe(201);
    expect(created.body.success).toBe(true);
    expect(created.body.conversation.title).toBe("Build a website");
    const id = created.body.conversation.id;

    const listed = await request(app)
      .get("/api/conversations")
      .set("Authorization", `Bearer ${tokenA}`);

    expect(listed.status).toBe(200);
    expect(listed.body.conversations).toHaveLength(1);
    expect(listed.body.conversations[0].messageCount).toBe(2);

    const loaded = await request(app)
      .get(`/api/conversations/${id}`)
      .set("Authorization", `Bearer ${tokenA}`);

    expect(loaded.status).toBe(200);
    expect(loaded.body.conversation.messages).toHaveLength(2);
    expect(loaded.body.conversation.messages[0].content).toBe("Build a website");
  });

  it("does not expose another user's conversation", async () => {
    const created = await request(app)
      .post("/api/conversations")
      .set("Authorization", `Bearer ${tokenA}`)
      .send({ messages: [{ role: "user", content: "Private conversation" }] });

    const id = created.body.conversation.id;

    const loadedByOtherUser = await request(app)
      .get(`/api/conversations/${id}`)
      .set("Authorization", `Bearer ${tokenB}`);

    expect(loadedByOtherUser.status).toBe(404);

    const deletedByOtherUser = await request(app)
      .delete(`/api/conversations/${id}`)
      .set("Authorization", `Bearer ${tokenB}`);

    expect(deletedByOtherUser.status).toBe(404);

    const stillOwned = await request(app)
      .get(`/api/conversations/${id}`)
      .set("Authorization", `Bearer ${tokenA}`);

    expect(stillOwned.status).toBe(200);
  });

  it("rejects invalid conversation messages", async () => {
    const response = await request(app)
      .post("/api/conversations")
      .set("Authorization", `Bearer ${tokenA}`)
      .send({ messages: [{ role: "admin", content: "Invalid role" }] });

    expect(response.status).toBe(400);
  });

  it("returns not found for an unknown conversation", async () => {
    const response = await request(app)
      .get("/api/conversations/unknown-conversation-id")
      .set("Authorization", `Bearer ${tokenA}`);

    expect(response.status).toBe(404);
  });
});
