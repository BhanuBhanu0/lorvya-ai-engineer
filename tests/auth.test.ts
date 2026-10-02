import {
    describe,
    expect,
    test
} from "vitest";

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

    test("creates a user with a hashed password", async () => {

        const email =
            `test-${Date.now()}@example.com`;

        const user =
            await createUser(
                "Auth Test User",
                email,
                "TestPassword123"
            );

        expect(user.id).toBeDefined();
        expect(user.name).toBe(
            "Auth Test User"
        );
        expect(user.email).toBe(email);

        expect(user.passwordHash).not.toBe(
            "TestPassword123"
        );

        const passwordValid =
            await verifyPassword(
                "TestPassword123",
                user.passwordHash
            );

        expect(passwordValid).toBe(true);
    });


    test("finds a user by email", async () => {

        const email =
            `find-${Date.now()}@example.com`;

        await createUser(
            "Find Test User",
            email,
            "TestPassword123"
        );

        const user =
            findUserByEmail(email);

        expect(user).toBeDefined();
        expect(user?.email).toBe(email);
    });


    test("rejects an incorrect password", async () => {

        const email =
            `wrong-${Date.now()}@example.com`;

        const user =
            await createUser(
                "Wrong Password User",
                email,
                "TestPassword123"
            );

        const passwordValid =
            await verifyPassword(
                "WrongPassword123",
                user.passwordHash
            );

        expect(passwordValid).toBe(false);
    });


    test("creates and retrieves a session", () => {

        const userId =
            "test-user-id";

        const token =
            createSession(userId);

        expect(token).toBeDefined();
        expect(token.length).toBeGreaterThan(20);

        const session =
            getSession(token);

        expect(session).toBeDefined();
        expect(session?.userId).toBe(userId);
        expect(session?.token).toBe(token);
    });


    test("deletes a session during logout", () => {

        const userId =
            "logout-test-user";

        const token =
            createSession(userId);

        expect(
            getSession(token)
        ).toBeDefined();

        deleteSession(token);

        expect(
            getSession(token)
        ).toBeUndefined();
    });

});