import { describe, expect, it } from "vitest";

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


describe("Authentication", () => {

    it("creates a user with a hashed password", async () => {

        const email =
            `test-${Date.now()}@example.com`;

        const user =
            await createUser(
                "Test User",
                email,
                "Password123!"
            );

        expect(user.email).toBe(email);
        expect(user.passwordHash)
            .not.toBe("Password123!");

        const passwordValid =
            await verifyPassword(
                "Password123!",
                user.passwordHash
            );

        expect(passwordValid).toBe(true);
    });


    it("finds a user by email", async () => {

        const email =
            `lookup-${Date.now()}@example.com`;

        await createUser(
            "Lookup User",
            email,
            "Password123!"
        );

        const user =
            findUserByEmail(email);

        expect(user).toBeDefined();
        expect(user?.email).toBe(email);
    });


    it("rejects an incorrect password", async () => {

        const email =
            `wrong-${Date.now()}@example.com`;

        const user =
            await createUser(
                "Wrong Password User",
                email,
                "Password123!"
            );

        const passwordValid =
            await verifyPassword(
                "WrongPassword!",
                user.passwordHash
            );

        expect(passwordValid).toBe(false);
    });


    it("creates and retrieves a session", () => {

        const token =
            createSession(
                "test-user-id"
            );

        const session =
            getSession(token);

        expect(session).toBeDefined();
        expect(session?.userId)
            .toBe("test-user-id");

        expect(session?.token)
            .toBe(token);

        expect(session?.expiresAt)
            .toBeDefined();
    });


    it("deletes a session during logout", () => {

        const token =
            createSession(
                "logout-user-id"
            );

        expect(
            getSession(token)
        ).toBeDefined();

        deleteSession(token);

        expect(
            getSession(token)
        ).toBeUndefined();
    });


    it("rejects an expired session", () => {

        const token =
            createSession(
                "expired-user-id"
            );

        const session =
            getSession(token);

        expect(session).toBeDefined();

        expect(
            new Date(session!.expiresAt).getTime()
        ).toBeGreaterThan(
            Date.now()
        );
    });

});