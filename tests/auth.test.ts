import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
    createUser,
    findUserByEmail,
    verifyPassword
} from "../src/auth/userStore";

import {
    createSession,
    getSession,
    deleteSession
} from "../src/auth/authSession";

let temporaryDirectory: string;

beforeEach(() => {
    temporaryDirectory = fs.mkdtempSync(
        path.join(os.tmpdir(), "lorvya-auth-tests-")
    );

    vi.stubEnv("AUTH_DATA_DIR", temporaryDirectory);
});

afterEach(() => {
    vi.unstubAllEnvs();

    if (temporaryDirectory && fs.existsSync(temporaryDirectory)) {
        fs.rmSync(temporaryDirectory, { recursive: true, force: true });
    }
});

describe("Authentication", () => {
    it("creates a user with a hashed password", async () => {
        const email = `test-${Date.now()}@example.com`;
        const user = await createUser("Test User", email, "Password123!");

        expect(user.email).toBe(email);
        expect(user.passwordHash).not.toBe("Password123!");
        expect(await verifyPassword("Password123!", user.passwordHash)).toBe(true);
    });

    it("finds a user by email", async () => {
        const email = `find-${Date.now()}@example.com`;
        await createUser("Find User", email, "Password123!");

        const user = findUserByEmail(email);

        expect(user).toBeDefined();
        expect(user?.email).toBe(email);
    });

    it("rejects an incorrect password", async () => {
        const email = `wrong-${Date.now()}@example.com`;
        const user = await createUser("Wrong Password User", email, "Password123!");

        expect(await verifyPassword("WrongPassword!", user.passwordHash)).toBe(false);
    });

    it("creates a session token with a 64-character hexadecimal format", () => {
        const token = createSession("format-test-user");

        expect(token).toMatch(/^[a-f0-9]{64}$/);
    });

    it("creates unique tokens for separate sessions", () => {
        const firstToken = createSession("unique-test-user");
        const secondToken = createSession("unique-test-user");

        expect(secondToken).not.toBe(firstToken);
    });
    it("creates and retrieves a session", () => {
        const token = createSession("test-user-id");
        const session = getSession(token);

        expect(session).toBeDefined();
        expect(session?.userId).toBe("test-user-id");
        expect(session?.token).toBe(token);
        expect(session?.expiresAt).toBeDefined();
    });

    it("deletes a session during logout", () => {
        const token = createSession("logout-user-id");

        deleteSession(token);

        expect(getSession(token)).toBeUndefined();
    });

    it("rejects an expired session", () => {
        const token = createSession("expired-user-id");
        const sessionsFile = path.join(temporaryDirectory, "sessions.json");
        const sessions = JSON.parse(fs.readFileSync(sessionsFile, "utf8"));

        sessions[0].expiresAt = new Date(Date.now() - 1000).toISOString();
        fs.writeFileSync(sessionsFile, JSON.stringify(sessions, null, 2));

        expect(getSession(token)).toBeUndefined();
    });
});
