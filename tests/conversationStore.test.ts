import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import {
    deleteConversation,
    getConversation,
    listConversations,
    saveConversation
} from "../src/server/conversationStore";

const userA = "11111111-1111-4111-8111-111111111111";
const userB = "22222222-2222-4222-8222-222222222222";

let temporaryDirectory: string;
let previousAuthDataDirectory: string | undefined;

beforeEach(() => {
    previousAuthDataDirectory = process.env.AUTH_DATA_DIR;
    temporaryDirectory = fs.mkdtempSync(
        path.join(os.tmpdir(), "lorvya-conversations-")
    );
    process.env.AUTH_DATA_DIR = temporaryDirectory;
});

afterEach(() => {
    if (previousAuthDataDirectory === undefined) {
        delete process.env.AUTH_DATA_DIR;
    } else {
        process.env.AUTH_DATA_DIR = previousAuthDataDirectory;
    }

    fs.rmSync(temporaryDirectory, { recursive: true, force: true });
});

describe("conversationStore", () => {
    it("creates and lists a conversation for its owner", () => {
        const saved = saveConversation(userA, {
            messages: [
                {
                    role: "user",
                    content: "Build a website",
                    createdAt: new Date().toISOString()
                },
                {
                    role: "assistant",
                    content: "Let's plan it.",
                    createdAt: new Date().toISOString()
                }
            ]
        });

        expect(saved.id).toBeTruthy();
        expect(saved.title).toBe("Build a website");
        expect(listConversations(userA)).toHaveLength(1);
        const updatedAgain = saveConversation(userA, {
            id: saved.id,
            messages: [
                { role: "user", content: "First task", createdAt: new Date().toISOString() },
                { role: "assistant", content: "Updated result", createdAt: new Date().toISOString() }
            ]
        });

        expect(updatedAgain.id).toBe(saved.id);
        expect(listConversations(userA)).toHaveLength(1);
        expect(getConversation(userA, saved.id)?.messages[1].content)
            .toBe("Updated result");
        expect(listConversations(userB)).toHaveLength(0);
    });

    it("loads a conversation only for its owner", () => {
        const saved = saveConversation(userA, {
            messages: [
                {
                    role: "user",
                    content: "Private task",
                    createdAt: new Date().toISOString()
                }
            ]
        });

        expect(getConversation(userA, saved.id)?.title).toBe("Private task");
        expect(getConversation(userB, saved.id)).toBeUndefined();
    });

    it("updates an existing conversation without creating a duplicate", () => {
        const saved = saveConversation(userA, {
            messages: [
                {
                    role: "user",
                    content: "First task",
                    createdAt: new Date().toISOString()
                }
            ]
        });

        const updated = saveConversation(userA, {
            id: saved.id,
            title: "Updated task",
            messages: [
                {
                    role: "user",
                    content: "First task",
                    createdAt: new Date().toISOString()
                },
                {
                    role: "assistant",
                    content: "Task result",
                    createdAt: new Date().toISOString()
                }
            ]
        });

        expect(updated.id).toBe(saved.id);
        expect(updated.title).toBe("Updated task");
        expect(updated.messages).toHaveLength(2);
        expect(listConversations(userA)).toHaveLength(1);
    });

    it("deletes only the requested owner's conversation", () => {
        const saved = saveConversation(userA, {
            messages: [
                {
                    role: "user",
                    content: "Delete me",
                    createdAt: new Date().toISOString()
                }
            ]
        });

        expect(deleteConversation(userB, saved.id)).toBe(false);
        expect(getConversation(userA, saved.id)).toBeDefined();
        expect(deleteConversation(userA, saved.id)).toBe(true);
        expect(getConversation(userA, saved.id)).toBeUndefined();
        expect(deleteConversation(userA, saved.id)).toBe(false);
    });

    it("rejects invalid messages and invalid user IDs", () => {
        expect(() =>
            saveConversation("invalid-user", { messages: [] })
        ).toThrow();

        expect(() =>
            saveConversation(userA, {
                messages: [
                    {
                        role: "user",
                        content: "x".repeat(10001),
                        createdAt: new Date().toISOString()
                    }
                ]
            })
        ).toThrow();
    });
});
